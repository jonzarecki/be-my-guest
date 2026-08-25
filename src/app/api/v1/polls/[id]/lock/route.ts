import { NextResponse } from "next/server";
import { z } from "zod";
import { lockCalendarForDinner } from "@/lib/calendar";
import { lockPollAndAssignHost } from "@/lib/mutations";
import { getGroup, getPoll } from "@/lib/queries";
import { handleAgentWrite } from "../../../_write";

const lockPollSchema = z.object({
  optionId: z.string().min(1),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: pollId } = await context.params;
  const poll = getPoll(pollId);
  if (!poll) {
    return NextResponse.json({ error: "poll_not_found" }, { status: 404 });
  }
  const group = getGroup(poll.groupId);
  const response = await handleAgentWrite(request, {
    endpoint: "polls.lock",
    scope: "dinners:write",
    bodySchema: lockPollSchema,
    seasonIdFromBody: () => group?.seasonId,
    action: (_auth, body) => lockPollAndAssignHost(pollId, body.optionId),
  });
  if (response.status === 200) {
    const payload = (await response.clone().json()) as { dryRun?: boolean; ok?: boolean; value?: { dinnerId?: string } };
    if (!payload.dryRun && payload.ok && payload.value?.dinnerId) {
      await lockCalendarForDinner(payload.value.dinnerId);
    }
  }
  return response;
}
