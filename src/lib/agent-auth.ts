import { createHash, randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { agentKeys } from "./db/schema";
import { insertAudit } from "./queries";

export const READ_SCOPES = [
  "season:read",
  "registration:read",
  "groups:read",
  "ballots:read",
  "scores:read",
] as const;

export const WRITE_SCOPES = ["groups:write", "dinners:write", "media:write"] as const;

export type AgentScope = (typeof READ_SCOPES)[number] | (typeof WRITE_SCOPES)[number];

export type AgentPrincipal = {
  id: string;
  scopes: string[];
  seasonIds: string[] | null;
};

export function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function createAgentKey(name: string): { raw: string; prefix: string; id: string } {
  const id = `akey_${randomBytes(6).toString("hex")}`;
  const secret = randomBytes(24).toString("base64url");
  const raw = `bmg_live_${secret}`;
  const prefix = raw.slice(0, 16);
  getDb()
    .insert(agentKeys)
    .values({
      id,
      name,
      prefix,
      hash: hashKey(raw),
      scopes: READ_SCOPES.join(","),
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

export function auditAgent(principal: AgentPrincipal, action: string, seasonId?: string): void {
  insertAudit({ agentKeyId: principal.id, action, seasonId });
}
