import { NextResponse } from "next/server";
import { z } from "zod";
import { createHostUnit } from "@/lib/mutations";
import { getGroup } from "@/lib/queries";
import { handleAgentWrite } from "../../../_write";

const createHostUnitSchema = z.object({
  personIds: z.array(z.string().min(1)).min(1),
  kind: z.enum(["singles", "couple"]),
  plusOneName: z.string().nullish(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: groupId } = await context.params;
  const group = getGroup(groupId);
  if (!group) {
    return NextResponse.json({ error: "group_not_found" }, { status: 404 });
  }
  return handleAgentWrite(request, {
    endpoint: "host-units.create",
    scope: "groups:write",
    bodySchema: createHostUnitSchema,
    seasonIdFromBody: () => group.seasonId,
    action: (_auth, body) => createHostUnit(groupId, body.personIds, body.kind, body.plusOneName),
  });
}
