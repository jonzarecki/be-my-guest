import { NextResponse } from "next/server";
import { z } from "zod";
import { createSeason } from "@/lib/mutations";
import { listSeasons, resolveSeasonId } from "@/lib/queries";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "../_auth";
import { handleAgentWrite } from "../_write";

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

const createSeasonSchema = z.object({
  slug: z.string().min(1),
  city: z.string().min(1),
  timezone: z.string().min(1),
  defaultLocale: z.string().min(1),
  supportedLocales: z.string().min(1),
  startsAt: z.string().min(1),
  googleFormId: z.string().nullish(),
  googleResponseSheetId: z.string().nullish(),
});

export async function POST(request: Request) {
  return handleAgentWrite(request, {
    endpoint: "seasons.create",
    scope: "seasons:write",
    bodySchema: createSeasonSchema,
    action: (_auth, body) => createSeason(body),
  });
}
