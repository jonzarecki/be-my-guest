import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/agent-auth";
import { createBackup } from "@/lib/backup";
import { agentFrom, auditAgent, isResponse, requireScope } from "../../_auth";

/**
 * Minimal-scope endpoint for the scheduled backup workflow. Deliberately not
 * wired through handleAgentWrite: a backup isn't a domain mutation (no
 * MutationResult, no dryRun — there's nothing to roll back), and it's
 * naturally safe to retry, so no Idempotency-Key requirement either.
 */
export async function POST(request: Request) {
  const auth = agentFrom(request);
  if (isResponse(auth)) {
    return auth;
  }
  if (!requireScope(auth, "backup:trigger")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!checkRateLimit(auth.id)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const record = await createBackup("scheduled", auth.id);
  auditAgent(auth, "backup.create", undefined, { backupId: record.id });
  return NextResponse.json({ ok: true, backup: record });
}
