import { NextResponse } from "next/server";
import { z } from "zod";
import { createPoll } from "@/lib/mutations";
import { getGroup } from "@/lib/queries";
import { handleAgentWrite } from "../../../_write";

const createPollSchema = z.object({
  dateOptions: z.array(z.string().min(1)).min(1),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: groupId } = await context.params;
  const group = getGroup(groupId);
  if (!group) {
    return NextResponse.json({ error: "group_not_found" }, { status: 404 });
  }
  return handleAgentWrite(request, {
    endpoint: "polls.create",
    scope: "dinners:write",
    bodySchema: createPollSchema,
    seasonIdFromBody: () => group.seasonId,
    action: (_auth, body) => createPoll(groupId, body.dateOptions),
  });
}
