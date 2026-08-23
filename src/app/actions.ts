"use server";

import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAgentKey, revokeAgentKey } from "@/lib/agent-auth";
import { adminCookieValue, isValidAdminPassword } from "@/lib/admin-auth";
import { lockCalendarForDinner } from "@/lib/calendar";
import { getDb } from "@/lib/db";
import {
  ballots,
  dinners,
  groups,
  memberships,
  people,
  pollOptions,
  polls,
  pollVotes,
  seasons,
  signups,
} from "@/lib/db/schema";
import { storeMedia } from "@/lib/media";
import { getDinner, hostUnitMemberIds, requireToken } from "@/lib/queries";
import { fetchFormRows } from "@/lib/sheets";
import { isLocale } from "@/i18n/config";

export async function loginAdmin(formData: FormData): Promise<void> {
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");
  if (!isValidAdminPassword(password)) {
    redirect(`/admin/login?error=1&next=${encodeURIComponent(next)}`);
  }
  (await cookies()).set("bmg_admin", adminCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function setLocale(formData: FormData): Promise<void> {
  const locale = String(formData.get("locale") ?? "");
  if (isLocale(locale)) {
    (await cookies()).set("BMG_LOCALE", locale, { path: "/", sameSite: "lax" });
  }
  const back = String(formData.get("back") ?? "/");
  redirect(back);
}

export async function syncRegistration(formData: FormData): Promise<void> {
  const seasonId = String(formData.get("seasonId") ?? "");
  const db = getDb();
  const season = db.select().from(seasons).where(eq(seasons.id, seasonId)).get();
  if (!season) {
    throw new Error("season");
  }
  const { rows } = await fetchFormRows(season.googleResponseSheetId);
  for (const row of rows) {
    const existing = db.select().from(signups).where(eq(signups.sheetRowId, row.sheetRowId)).get();
    if (existing) {
      continue;
    }
    const personId = `person_${nanoid(8)}`;
    db.insert(people)
      .values({
        id: personId,
        name: row.name,
        email: row.email,
        address: row.address,
        diet: row.diet,
        seasonAdmin: false,
      })
      .run();
    db.insert(signups)
      .values({
        id: `signup_${nanoid(8)}`,
        seasonId,
        personId,
        format: row.format,
        partnerName: row.partnerName ?? null,
        whoIKnow: row.whoIKnow ?? null,
        notes: row.notes ?? null,
        sheetRowId: row.sheetRowId,
        status: "pending",
      })
      .run();
  }
  redirect(`/admin/registration?season=${seasonId}&synced=1`);
}

export async function createGroup(formData: FormData): Promise<void> {
  const seasonId = String(formData.get("seasonId") ?? "");
  const format = String(formData.get("format") ?? "singles");
  const existing = getDb().select().from(groups).where(eq(groups.seasonId, seasonId)).all();
  const displayNumber = existing.reduce((max, g) => Math.max(max, g.displayNumber), 0) + 1;
  getDb()
    .insert(groups)
    .values({
      id: `group_${nanoid(8)}`,
      seasonId,
      displayNumber,
      format,
      membershipsLocked: false,
    })
    .run();
  redirect(`/admin/placement?season=${seasonId}`);
}

export async function assignSignup(formData: FormData): Promise<void> {
  const signupId = String(formData.get("signupId") ?? "");
  const groupId = String(formData.get("groupId") ?? "");
  const asAdmin = formData.get("asAdmin") === "on";
  const db = getDb();
  const signup = db.select().from(signups).where(eq(signups.id, signupId)).get();
  if (!signup || !groupId) {
    return;
  }
  db.insert(memberships)
    .values({
      id: `mem_${nanoid(8)}`,
      groupId,
      personId: signup.personId,
      role: asAdmin ? "group_admin" : "participant",
    })
    .onConflictDoNothing()
    .run();
  db.update(signups).set({ status: "grouped" }).where(eq(signups.id, signupId)).run();
  redirect(`/admin/placement?season=${signup.seasonId}`);
}

export async function setGroupAdmin(formData: FormData): Promise<void> {
  const groupId = String(formData.get("groupId") ?? "");
  const personId = String(formData.get("personId") ?? "");
  const db = getDb();
  const mems = db.select().from(memberships).where(eq(memberships.groupId, groupId)).all();
  for (const mem of mems) {
    db.update(memberships)
      .set({ role: mem.personId === personId ? "group_admin" : "participant" })
      .where(eq(memberships.id, mem.id))
      .run();
  }
  const season = db.select().from(groups).where(eq(groups.id, groupId)).get();
  redirect(`/admin?season=${season?.seasonId ?? ""}`);
}

export async function lockGroup(formData: FormData): Promise<void> {
  const groupId = String(formData.get("groupId") ?? "");
  getDb().update(groups).set({ membershipsLocked: true }).where(eq(groups.id, groupId)).run();
  const g = getDb().select().from(groups).where(eq(groups.id, groupId)).get();
  redirect(`/admin/placement?season=${g?.seasonId ?? ""}`);
}

export async function revealDinner(formData: FormData): Promise<void> {
  const dinnerId = String(formData.get("dinnerId") ?? "");
  const groupId = String(formData.get("groupId") ?? "");
  getDb()
    .update(dinners)
    .set({ scoresRevealedAt: new Date().toISOString(), status: "done" })
    .where(eq(dinners.id, dinnerId))
    .run();
  redirect(`/admin/groups/${groupId}`);
}

export async function saveHostDinner(formData: FormData): Promise<void> {
  const dinnerId = String(formData.get("dinnerId") ?? "");
  const token = String(formData.get("t") ?? "");
  const tok = requireToken(token, "host_dinner", dinnerId);
  if (!tok) {
    throw new Error("unauthorized");
  }
  const startsAt = String(formData.get("startsAt") ?? "") || null;
  const accessNotes = String(formData.get("accessNotes") ?? "") || null;
  getDb()
    .update(dinners)
    .set({ startsAt, accessNotes, status: startsAt ? "scheduled" : "draft" })
    .where(eq(dinners.id, dinnerId))
    .run();
  const file = formData.get("menu");
  if (file instanceof File && file.size > 0) {
    await storeMedia(file, dinnerId, "menu", tok.personId);
  }
  redirect(`/host/${dinnerId}?t=${token}`);
}

export async function votePoll(formData: FormData): Promise<void> {
  const token = String(formData.get("t") ?? "");
  const groupId = String(formData.get("groupId") ?? "");
  const optionId = String(formData.get("optionId") ?? "");
  const choice = String(formData.get("choice") ?? "");
  const tok = requireToken(token, "group", groupId);
  if (!tok) {
    throw new Error("unauthorized");
  }
  getDb()
    .insert(pollVotes)
    .values({
      id: `vote_${nanoid(8)}`,
      optionId,
      personId: tok.personId,
      choice,
    })
    .onConflictDoNothing()
    .run();
  redirect(`/g/${groupId}?t=${token}`);
}

export async function lockPoll(formData: FormData): Promise<void> {
  const groupId = String(formData.get("groupId") ?? "");
  const optionId = String(formData.get("optionId") ?? "");
  const dinnerId = String(formData.get("dinnerId") ?? "");
  const db = getDb();
  const opt = db.select().from(pollOptions).where(eq(pollOptions.id, optionId)).get();
  db.update(dinners)
    .set({ startsAt: opt?.startsAt ?? null, status: "scheduled" })
    .where(eq(dinners.id, dinnerId))
    .run();
  db.update(polls)
    .set({ lockedAt: new Date().toISOString(), dinnerId })
    .where(eq(polls.groupId, groupId))
    .run();
  await lockCalendarForDinner(dinnerId);
  redirect(`/admin/groups/${groupId}`);
}

export async function submitBallot(formData: FormData): Promise<void> {
  const dinnerId = String(formData.get("dinnerId") ?? "");
  const token = String(formData.get("t") ?? "");
  const tok = requireToken(token, "rate_dinner", dinnerId);
  if (!tok) {
    throw new Error("unauthorized");
  }
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    throw new Error("dinner");
  }
  const hosts = new Set(hostUnitMemberIds(dinner.hostUnitId));
  if (hosts.has(tok.personId)) {
    throw new Error("self-score");
  }
  const existing = getDb()
    .select()
    .from(ballots)
    .where(eq(ballots.dinnerId, dinnerId))
    .all()
    .find((b) => b.graderId === tok.personId);
  if (existing) {
    redirect(`/rate/${dinnerId}?t=${token}&done=1`);
  }
  const axis = (name: string): number => {
    const n = Number(formData.get(name));
    if (!Number.isInteger(n) || n < 1 || n > 10) {
      throw new Error("axis");
    }
    return n;
  };
  getDb()
    .insert(ballots)
    .values({
      id: `bal_${nanoid(8)}`,
      dinnerId,
      graderId: tok.personId,
      food: axis("food"),
      hagasha: axis("hagasha"),
      hospitality: axis("hospitality"),
      general: axis("general"),
      submittedAt: new Date().toISOString(),
    })
    .run();
  redirect(`/rate/${dinnerId}?t=${token}&done=1`);
}

export async function mintAgentKey(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "agent");
  const { raw } = createAgentKey(name);
  redirect(`/admin/settings?newKey=${encodeURIComponent(raw)}`);
}

export async function revokeKeyAction(formData: FormData): Promise<void> {
  revokeAgentKey(String(formData.get("id") ?? ""));
  redirect("/admin/settings");
}

export async function saveSeasonSettings(formData: FormData): Promise<void> {
  const seasonId = String(formData.get("seasonId") ?? "");
  getDb()
    .update(seasons)
    .set({
      googleFormId: String(formData.get("googleFormId") ?? "") || null,
      googleResponseSheetId: String(formData.get("googleResponseSheetId") ?? "") || null,
    })
    .where(eq(seasons.id, seasonId))
    .run();
  const adminIds = new Set(formData.getAll("seasonAdmin").map(String));
  const seasonSignups = getDb().select().from(signups).where(eq(signups.seasonId, seasonId)).all();
  for (const signup of seasonSignups) {
    getDb()
      .update(people)
      .set({ seasonAdmin: adminIds.has(signup.personId) })
      .where(eq(people.id, signup.personId))
      .run();
  }
  redirect(`/admin/settings?season=${seasonId}`);
}

export async function uploadPhoto(formData: FormData): Promise<void> {
  const dinnerId = String(formData.get("dinnerId") ?? "");
  const token = String(formData.get("t") ?? "");
  const groupId = String(formData.get("groupId") ?? "");
  const tok = requireToken(token, "group", groupId);
  if (!tok) {
    throw new Error("unauthorized");
  }
  const file = formData.get("photo");
  if (file instanceof File && file.size > 0) {
    await storeMedia(file, dinnerId, "photo", tok.personId);
  }
  redirect(`/g/${groupId}?t=${token}`);
}
