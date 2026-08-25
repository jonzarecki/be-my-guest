import { z } from "zod";
import { createGroup } from "@/lib/mutations";
import { handleAgentWrite } from "../../../_write";

const createGroupSchema = z.object({
  format: z.enum(["singles", "couple"]),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleAgentWrite(request, {
    endpoint: "groups.create",
    scope: "groups:write",
    bodySchema: createGroupSchema,
    seasonIdFromBody: () => id,
    action: (_auth, body) => createGroup(id, body.format),
  });
}
