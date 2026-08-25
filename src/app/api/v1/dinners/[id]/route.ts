import { NextResponse } from "next/server";
import { z } from "zod";
import { updateDinner } from "@/lib/mutations";
import { getDinner, getGroup } from "@/lib/queries";
import { handleAgentWrite } from "../../_write";

const updateDinnerSchema = z.object({
  startsAt: z.string().nullish(),
  accessNotes: z.string().nullish(),
  status: z.enum(["draft", "polling", "scheduled", "postponed", "done", "cancelled"]).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: dinnerId } = await context.params;
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return NextResponse.json({ error: "dinner_not_found" }, { status: 404 });
  }
  const group = getGroup(dinner.groupId);
  return handleAgentWrite(request, {
    endpoint: "dinners.update",
    scope: "dinners:write",
    bodySchema: updateDinnerSchema,
    seasonIdFromBody: () => group?.seasonId,
    action: (_auth, body) => updateDinner(dinnerId, body),
  });
}
