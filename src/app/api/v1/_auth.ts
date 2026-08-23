import { NextResponse } from "next/server";
import { authenticateAgent, auditAgent, requireScope, seasonAllowed, type AgentPrincipal } from "@/lib/agent-auth";

export function agentFrom(request: Request): AgentPrincipal | NextResponse {
  const principal = authenticateAgent(request.headers.get("authorization"));
  if (!principal) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return principal;
}

export function isResponse(value: AgentPrincipal | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

export { auditAgent, requireScope, seasonAllowed };
