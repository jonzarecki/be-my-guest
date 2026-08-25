import { NextResponse } from "next/server";
import { z } from "zod";
import { updateSeason } from "@/lib/mutations";
import {
  dinnersForGroup,
  getSeason,
  missingBallotPeople,
  nextDinner,
  seasonGroups,
  seasonKpis,
} from "@/lib/queries";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "../../_auth";
import { handleAgentWrite } from "../../_write";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = agentFrom(request);
  if (isResponse(auth)) {
    return auth;
  }
  if (!requireScope(auth, "groups:read")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  if (!seasonAllowed(auth, id)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const season = getSeason(id);
  if (!season) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  auditAgent(auth, "season.snapshot", id);
  const groups = seasonGroups(id).map((group) => {
    const next = nextDinner(group.id);
    return {
      id: group.id,
      displayNumber: group.displayNumber,
      nextDinner: next
        ? {
            id: next.id,
            startsAt: next.startsAt,
            address: next.address,
            missingBallots: missingBallotPeople(next.id).map((p) => p.name),
          }
        : null,
      dinnerCount: dinnersForGroup(group.id).length,
    };
  });
  return NextResponse.json({ season, kpis: seasonKpis(id), groups });
}

const updateSeasonSchema = z.object({
  city: z.string().min(1).optional(),
  timezone: z.string().min(1).optional(),
  defaultLocale: z.string().min(1).optional(),
  supportedLocales: z.string().min(1).optional(),
  startsAt: z.string().min(1).optional(),
  googleFormId: z.string().nullish(),
  googleResponseSheetId: z.string().nullish(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleAgentWrite(request, {
    endpoint: "seasons.update",
    scope: "seasons:write",
    bodySchema: updateSeasonSchema,
    seasonIdFromBody: () => id,
    action: (_auth, body) => updateSeason(id, body),
  });
}
