import { createHash, randomBytes } from "crypto";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import { agentKeys, idempotencyKeys } from "./db/schema";
import { insertAudit } from "./queries";

export const READ_SCOPES = [
  "season:read",
  "registration:read",
  "groups:read",
  "ballots:read",
  "scores:read",
] as const;

export const WRITE_SCOPES = [
  "groups:write",
  "dinners:write",
  "media:write",
  "seasons:write",
  "backup:trigger",
] as const;

export const ALL_SCOPES = [...READ_SCOPES, ...WRITE_SCOPES] as const;

export type AgentScope = (typeof READ_SCOPES)[number] | (typeof WRITE_SCOPES)[number];

export function sanitizeScopes(requested: string[]): AgentScope[] {
  const valid = requested.filter((scope): scope is AgentScope => (ALL_SCOPES as readonly string[]).includes(scope));
  const deduped = [...new Set(valid)];
  return deduped.length > 0 ? deduped : [...READ_SCOPES];
}

export type AgentPrincipal = {
  id: string;
  scopes: string[];
  seasonIds: string[] | null;
};

export function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function createAgentKey(name: string, requestedScopes: string[] = []): { raw: string; prefix: string; id: string } {
  const id = `akey_${randomBytes(6).toString("hex")}`;
  const secret = randomBytes(24).toString("base64url");
  const raw = `bmg_live_${secret}`;
  const prefix = raw.slice(0, 16);
  const scopes = sanitizeScopes(requestedScopes);
  getDb()
    .insert(agentKeys)
    .values({
      id,
      name,
      prefix,
      hash: hashKey(raw),
      scopes: scopes.join(","),
      seasonIds: null,
      createdAt: new Date().toISOString(),
    })
    .run();
  return { raw, prefix, id };
}

export function revokeAgentKey(id: string): void {
  getDb()
    .update(agentKeys)
    .set({ revokedAt: new Date().toISOString() })
    .where(eq(agentKeys.id, id))
    .run();
}

export function authenticateAgent(header: string | null): AgentPrincipal | null {
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  const raw = header.slice("Bearer ".length).trim();
  const hash = hashKey(raw);
  const row = getDb().select().from(agentKeys).where(eq(agentKeys.hash, hash)).get();
  if (!row || row.revokedAt) {
    return null;
  }
  return {
    id: row.id,
    scopes: row.scopes.split(",").filter(Boolean),
    seasonIds: row.seasonIds ? row.seasonIds.split(",").filter(Boolean) : null,
  };
}

export function requireScope(principal: AgentPrincipal, scope: AgentScope): boolean {
  return principal.scopes.includes(scope);
}

export function seasonAllowed(principal: AgentPrincipal, seasonId: string): boolean {
  if (!principal.seasonIds || principal.seasonIds.length === 0) {
    return true;
  }
  return principal.seasonIds.includes(seasonId);
}

export function auditAgent(principal: AgentPrincipal, action: string, seasonId?: string, meta?: unknown): void {
  insertAudit({
    agentKeyId: principal.id,
    action,
    seasonId,
    meta: meta !== undefined ? JSON.stringify(meta) : undefined,
  });
}

// ---------------------------------------------------------------------------
// Idempotency-Key support for agent write endpoints.
// ---------------------------------------------------------------------------

export function hashRequestBody(body: unknown): string {
  return createHash("sha256").update(JSON.stringify(body ?? null)).digest("hex");
}

export type IdempotencyLookup =
  | { hit: false }
  | { hit: true; conflict: true }
  | { hit: true; conflict: false; status: number; body: string };

/** Looks up a prior response for this (key, agent, endpoint) triple, if any. */
export function lookupIdempotencyKey(
  agentKeyId: string,
  endpoint: string,
  key: string,
  requestHash: string,
): IdempotencyLookup {
  const row = getDb()
    .select()
    .from(idempotencyKeys)
    .where(
      and(
        eq(idempotencyKeys.key, key),
        eq(idempotencyKeys.agentKeyId, agentKeyId),
        eq(idempotencyKeys.endpoint, endpoint),
      ),
    )
    .get();
  if (!row) {
    return { hit: false };
  }
  if (row.requestHash !== requestHash) {
    return { hit: true, conflict: true };
  }
  return { hit: true, conflict: false, status: row.responseStatus, body: row.responseBody };
}

export function recordIdempotencyKey(
  agentKeyId: string,
  endpoint: string,
  key: string,
  requestHash: string,
  status: number,
  body: string,
): void {
  getDb()
    .insert(idempotencyKeys)
    .values({
      id: `idem_${nanoid(8)}`,
      key,
      agentKeyId,
      endpoint,
      requestHash,
      responseStatus: status,
      responseBody: body,
      createdAt: new Date().toISOString(),
    })
    .onConflictDoNothing()
    .run();
}

// ---------------------------------------------------------------------------
// Simple per-key rate limiting (single-instance token bucket).
// Known limitation: resets if the Fly machine restarts, and doesn't share
// state across multiple machines. Fine at this app's traffic scale; revisit
// with a shared store (e.g. the DB or Redis) before scaling out.
// ---------------------------------------------------------------------------

export type RateBucket = { tokens: number; lastRefillMs: number };

export const RATE_LIMIT_CAPACITY = 60;
export const RATE_LIMIT_WINDOW_MS = 60_000;

/** Pure refill-then-consume step — unit-testable without real time or module state. */
export function consumeRateLimitToken(
  bucket: RateBucket | undefined,
  nowMs: number,
): { allowed: boolean; bucket: RateBucket } {
  const previous = bucket ?? { tokens: RATE_LIMIT_CAPACITY, lastRefillMs: nowMs };
  const elapsedMs = Math.max(0, nowMs - previous.lastRefillMs);
  const refilled = Math.min(
    RATE_LIMIT_CAPACITY,
    previous.tokens + (elapsedMs / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_CAPACITY,
  );
  if (refilled < 1) {
    return { allowed: false, bucket: { tokens: refilled, lastRefillMs: nowMs } };
  }
  return { allowed: true, bucket: { tokens: refilled - 1, lastRefillMs: nowMs } };
}

const rateLimitBuckets = new Map<string, RateBucket>();

export function checkRateLimit(agentKeyId: string, nowMs: number = Date.now()): boolean {
  const result = consumeRateLimitToken(rateLimitBuckets.get(agentKeyId), nowMs);
  rateLimitBuckets.set(agentKeyId, result.bucket);
  return result.allowed;
}

export function resetRateLimiterForTests(): void {
  rateLimitBuckets.clear();
}
