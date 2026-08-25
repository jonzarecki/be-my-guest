import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import {
  checkRateLimit,
  hashRequestBody,
  lookupIdempotencyKey,
  recordIdempotencyKey,
  type AgentPrincipal,
  type AgentScope,
} from "@/lib/agent-auth";
import { withDryRunRollback, type MutationResult } from "@/lib/mutations";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "./_auth";

type WriteOptions<TBody, TValue> = {
  endpoint: string;
  scope: AgentScope;
  bodySchema: ZodType<TBody>;
  seasonIdFromBody?: (body: TBody) => string | undefined;
  action: (auth: AgentPrincipal, body: TBody) => MutationResult<TValue>;
};

/**
 * Shared plumbing for every agent-writable route: auth, scope check, per-key
 * rate limit, Idempotency-Key replay, `dryRun` (real mutation, rolled back),
 * and an audit-log entry carrying the request + result. Routes only supply
 * a zod body schema and the mutation call — never raw SQL.
 */
export async function handleAgentWrite<TBody, TValue>(
  request: Request,
  options: WriteOptions<TBody, TValue>,
): Promise<NextResponse> {
  const auth = agentFrom(request);
  if (isResponse(auth)) {
    return auth;
  }
  if (!requireScope(auth, options.scope)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!checkRateLimit(auth.id)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const rawJson: unknown = await request.json().catch(() => null);
  if (rawJson === null || typeof rawJson !== "object") {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const dryRun = Boolean((rawJson as Record<string, unknown>).dryRun);
  const parsed = options.bodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", issues: parsed.error.issues }, { status: 400 });
  }
  const body = parsed.data;
  const seasonId = options.seasonIdFromBody?.(body);
  if (seasonId && !seasonAllowed(auth, seasonId)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const requestHash = hashRequestBody(rawJson);
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey && !dryRun) {
    const lookup = lookupIdempotencyKey(auth.id, options.endpoint, idempotencyKey, requestHash);
    if (lookup.hit) {
      if (lookup.conflict) {
        return NextResponse.json({ error: "idempotency_key_conflict" }, { status: 409 });
      }
      return new NextResponse(lookup.body, { status: lookup.status, headers: { "content-type": "application/json" } });
    }
  }

  const runAction = () => options.action(auth, body);
  let result: MutationResult<TValue>;
  try {
    result = dryRun ? withDryRunRollback(runAction) : runAction();
  } catch (error) {
    return NextResponse.json(
      { error: "internal_error", detail: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }

  const status = result.ok ? 200 : 422;
  const responseBody = JSON.stringify({ dryRun, ...result });
  if (idempotencyKey && !dryRun) {
    recordIdempotencyKey(auth.id, options.endpoint, idempotencyKey, requestHash, status, responseBody);
  }
  auditAgent(auth, options.endpoint, seasonId, { body, result });
  return new NextResponse(responseBody, { status, headers: { "content-type": "application/json" } });
}
