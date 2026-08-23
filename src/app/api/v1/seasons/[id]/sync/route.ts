import { NextResponse } from "next/server";
import { fetchFormRows } from "@/lib/sheets";
import { getSeason } from "@/lib/queries";
import { agentFrom, auditAgent, isResponse, requireScope, seasonAllowed } from "../../../_auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = agentFrom(request);
  if (isResponse(auth)) {
    return auth;
  }
  if (!requireScope(auth, "registration:read")) {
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
  auditAgent(auth, "registration.preview", id);
  const result = await fetchFormRows(season.googleResponseSheetId);
  return NextResponse.json(result);
}
