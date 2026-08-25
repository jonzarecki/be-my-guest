import { NextResponse } from "next/server";
import { z } from "zod";
import { placeSignup } from "@/lib/mutations";
import { getSignup } from "@/lib/queries";
import { handleAgentWrite } from "../_write";

const placeSignupSchema = z.object({
  signupId: z.string().min(1),
  groupId: z.string().min(1),
  asAdmin: z.boolean().optional(),
});

export async function POST(request: Request) {
  const bodyPreview = (await request.clone().json().catch(() => null)) as { signupId?: string } | null;
  const signup = bodyPreview?.signupId ? getSignup(bodyPreview.signupId) : undefined;
  if (bodyPreview?.signupId && !signup) {
    return NextResponse.json({ error: "signup_not_found" }, { status: 404 });
  }
  return handleAgentWrite(request, {
    endpoint: "memberships.create",
    scope: "groups:write",
    bodySchema: placeSignupSchema,
    seasonIdFromBody: () => signup?.seasonId,
    action: (_auth, body) => placeSignup(body.signupId, body.groupId, Boolean(body.asAdmin)),
  });
}
