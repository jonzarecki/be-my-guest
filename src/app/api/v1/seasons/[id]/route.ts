import { NextResponse } from "next/server";
import {
  dinnersForGroup,
  getSeason,
  missingBallotPeople,
  nextDinner,
  seasonGroups,
  seasonKpis,
} from "@/lib/queries";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "../../_auth";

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
