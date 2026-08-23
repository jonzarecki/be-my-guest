import { NextResponse } from "next/server";
import { listSeasons, resolveSeasonId } from "@/lib/queries";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "../_auth";

export async function GET(request: Request) {
  const auth = agentFrom(request);
  if (isResponse(auth)) {
    return auth;
  }
  if (!requireScope(auth, "season:read")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const url = new URL(request.url);
  const seasonId = resolveSeasonId(url.searchParams.get("seasonId") ?? undefined);
  auditAgent(auth, "seasons.list", seasonId);
  const seasons = listSeasons().filter((s) => seasonAllowed(auth, s.id));
  return NextResponse.json({ seasons, defaultSeasonId: seasonId });
}
