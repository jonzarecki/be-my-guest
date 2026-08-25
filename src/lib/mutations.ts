import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb, getRawSqlite } from "./db";
import {
  dinners,
  groups,
  hostUnitMembers,
  hostUnits,
  memberships,
  pollOptions,
  pollVotes,
  polls,
  seasons,
  signups,
} from "./db/schema";
import { getDinner, getGroup, getPerson, groupMembers, hostUnitMemberIds } from "./queries";

export type MutationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): MutationResult<T> => ({ ok: true, value });
const err = <T>(error: string): MutationResult<T> => ({ ok: false, error });

class DryRunRollback extends Error {}

/**
 * Runs `mutationFn` for real against the DB inside a transaction, then always
 * rolls it back — so callers see the actual result a write would produce
 * (including constraint failures), with nothing persisted. Used by the agent
 * API's `dryRun` flag.
 */
export function withDryRunRollback<T>(mutationFn: () => T): T {
  const raw = getRawSqlite();
  let captured: T | undefined;
  let captureError: unknown;
  const runInTransaction = raw.transaction(() => {
    try {
      captured = mutationFn();
    } catch (error) {
      captureError = error;
    }
    throw new DryRunRollback();
  });
  try {
    runInTransaction();
  } catch (error) {
    if (!(error instanceof DryRunRollback)) {
      throw error;
    }
  }
  if (captureError) {
    throw captureError;
  }
  return captured as T;
}

// ---------------------------------------------------------------------------
// Pure helpers (unit-testable without a DB)
// ---------------------------------------------------------------------------

export type HostUnitKind = "singles" | "couple";

/** Business rule for HostUnit shape: singles = exactly one person, couple = exactly two, no dupes. */
export function validateHostUnitComposition(kind: HostUnitKind, personIds: string[]): string | null {
  if (new Set(personIds).size !== personIds.length) {
    return "duplicate_person";
  }
  if (kind === "singles" && personIds.length !== 1) {
    return "singles_needs_one_person";
  }
  if (kind === "couple" && personIds.length !== 2) {
    return "couple_needs_two_people";
  }
  return null;
}

/**
 * Given each HostUnit's member ids and the set of people who voted `can_host` on the
 * winning poll option, resolve which single HostUnit should become the dinner's host.
 * Returns null when the vote is ambiguous (zero or more than one matching HostUnit) —
 * callers must not guess in that case.
 */
export function resolveHostUnitFromVoters(
  hostUnitMembersByUnit: Record<string, string[]>,
  canHostVoterIds: string[],
): string | null {
  const voters = new Set(canHostVoterIds);
  const matches = Object.entries(hostUnitMembersByUnit).filter(([, members]) => members.some((id) => voters.has(id)));
  return matches.length === 1 ? matches[0][0] : null;
}

// ---------------------------------------------------------------------------
// DB-backed mutations — the single place business rules live for both the
// human admin UI (src/app/actions.ts) and the agent API (src/app/api/v1/**).
// ---------------------------------------------------------------------------

export function createSeason(input: {
  slug: string;
  city: string;
  timezone: string;
  defaultLocale: string;
  supportedLocales: string;
  startsAt: string;
  googleFormId?: string | null;
  googleResponseSheetId?: string | null;
}): MutationResult<{ id: string }> {
  const db = getDb();
  if (db.select().from(seasons).where(eq(seasons.slug, input.slug)).get()) {
    return err("slug_taken");
  }
  const id = `season_${nanoid(8)}`;
  db.insert(seasons)
    .values({
      id,
      slug: input.slug,
      city: input.city,
      timezone: input.timezone,
      defaultLocale: input.defaultLocale,
      supportedLocales: input.supportedLocales,
      startsAt: input.startsAt,
      googleFormId: input.googleFormId ?? null,
      googleResponseSheetId: input.googleResponseSheetId ?? null,
    })
    .run();
  return ok({ id });
}

export function updateSeason(
  id: string,
  patch: Partial<{
    city: string;
    timezone: string;
    defaultLocale: string;
    supportedLocales: string;
    googleFormId: string | null;
    googleResponseSheetId: string | null;
    startsAt: string;
  }>,
): MutationResult<{ id: string }> {
  const db = getDb();
  if (!db.select().from(seasons).where(eq(seasons.id, id)).get()) {
    return err("not_found");
  }
  db.update(seasons).set(patch).where(eq(seasons.id, id)).run();
  return ok({ id });
}

export function createGroup(seasonId: string, format: string): MutationResult<{ id: string; displayNumber: number }> {
  const db = getDb();
  const existing = db.select().from(groups).where(eq(groups.seasonId, seasonId)).all();
  const displayNumber = existing.reduce((max, g) => Math.max(max, g.displayNumber), 0) + 1;
  const id = `group_${nanoid(8)}`;
  db.insert(groups).values({ id, seasonId, displayNumber, format, membershipsLocked: false }).run();
  return ok({ id, displayNumber });
}

export function placeSignup(signupId: string, groupId: string, asAdmin: boolean): MutationResult<{ personId: string }> {
  const db = getDb();
  const signup = db.select().from(signups).where(eq(signups.id, signupId)).get();
  if (!signup) {
    return err("signup_not_found");
  }
  if (!getGroup(groupId)) {
    return err("group_not_found");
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
  return ok({ personId: signup.personId });
}

export function createHostUnit(
  groupId: string,
  personIds: string[],
  kind: HostUnitKind,
  plusOneName?: string | null,
): MutationResult<{ id: string }> {
  const compositionError = validateHostUnitComposition(kind, personIds);
  if (compositionError) {
    return err(compositionError);
  }
  if (!getGroup(groupId)) {
    return err("group_not_found");
  }
  const memberIds = new Set(groupMembers(groupId).map((row) => row.membership.personId));
  for (const personId of personIds) {
    if (!memberIds.has(personId)) {
      return err("person_not_group_member");
    }
  }
  const db = getDb();
  const id = `hu_${nanoid(8)}`;
  db.insert(hostUnits)
    .values({ id, groupId, kind, plusOneName: plusOneName ?? null })
    .run();
  for (const personId of personIds) {
    db.insert(hostUnitMembers)
      .values({ id: `hum_${nanoid(8)}`, hostUnitId: id, personId })
      .onConflictDoNothing()
      .run();
  }
  return ok({ id });
}

export function createDinner(groupId: string, hostUnitId: string): MutationResult<{ id: string }> {
  const group = getGroup(groupId);
  if (!group) {
    return err("group_not_found");
  }
  const db = getDb();
  const hostUnit = db.select().from(hostUnits).where(eq(hostUnits.id, hostUnitId)).get();
  if (!hostUnit || hostUnit.groupId !== groupId) {
    return err("host_unit_not_found");
  }
  const hostPerson = hostUnitMemberIds(hostUnitId)
    .map((personId) => getPerson(personId))
    .find((person) => person?.address);
  if (!hostPerson) {
    return err("host_address_missing");
  }
  const id = `dinner_${nanoid(8)}`;
  db.insert(dinners)
    .values({ id, groupId, hostUnitId, address: hostPerson.address, status: "draft" })
    .run();
  return ok({ id });
}

export function updateDinner(
  dinnerId: string,
  patch: Partial<{ startsAt: string | null; accessNotes: string | null; status: string }>,
): MutationResult<{ id: string }> {
  if (!getDinner(dinnerId)) {
    return err("dinner_not_found");
  }
  getDb().update(dinners).set(patch).where(eq(dinners.id, dinnerId)).run();
  return ok({ id: dinnerId });
}

export function createPoll(groupId: string, dateOptions: string[]): MutationResult<{ id: string; optionIds: string[] }> {
  if (dateOptions.length === 0) {
    return err("no_date_options");
  }
  if (!getGroup(groupId)) {
    return err("group_not_found");
  }
  const db = getDb();
  const openExisting = db
    .select()
    .from(polls)
    .where(eq(polls.groupId, groupId))
    .all()
    .find((poll) => !poll.lockedAt);
  if (openExisting) {
    return err("poll_already_open");
  }
  const id = `poll_${nanoid(8)}`;
  db.insert(polls).values({ id, groupId, dinnerId: null, lockedAt: null }).run();
  const optionIds = dateOptions.map((startsAt) => {
    const optionId = `popt_${nanoid(8)}`;
    db.insert(pollOptions).values({ id: optionId, pollId: id, startsAt }).run();
    return optionId;
  });
  return ok({ id, optionIds });
}

/**
 * Locks a poll on its winning date option. If the poll already has a draft dinner,
 * that dinner is scheduled and its host is switched to whoever's HostUnit voted
 * `can_host` for the winning option, when that resolves unambiguously (see
 * resolveHostUnitFromVoters). If there's no dinner yet, one is created from the
 * resolved HostUnit — the plan's rule that locking "sets host if can_host was used
 * to pick the HostUnit".
 */
export function lockPollAndAssignHost(pollId: string, winningOptionId: string): MutationResult<{ dinnerId: string }> {
  const db = getDb();
  const poll = db.select().from(polls).where(eq(polls.id, pollId)).get();
  if (!poll) {
    return err("poll_not_found");
  }
  const option = db.select().from(pollOptions).where(eq(pollOptions.id, winningOptionId)).get();
  if (!option || option.pollId !== pollId) {
    return err("option_not_found");
  }
  const canHostVoterIds = db
    .select()
    .from(pollVotes)
    .where(eq(pollVotes.optionId, winningOptionId))
    .all()
    .filter((vote) => vote.choice === "can_host")
    .map((vote) => vote.personId);
  const unitsInGroup = db.select().from(hostUnits).where(eq(hostUnits.groupId, poll.groupId)).all();
  const membersByUnit: Record<string, string[]> = {};
  for (const unit of unitsInGroup) {
    membersByUnit[unit.id] = hostUnitMemberIds(unit.id);
  }
  const resolvedHostUnitId = resolveHostUnitFromVoters(membersByUnit, canHostVoterIds);

  let dinnerId = poll.dinnerId ?? null;
  if (dinnerId) {
    const dinner = getDinner(dinnerId);
    if (!dinner) {
      return err("dinner_not_found");
    }
    db.update(dinners)
      .set({ startsAt: option.startsAt, status: "scheduled", hostUnitId: resolvedHostUnitId ?? dinner.hostUnitId })
      .where(eq(dinners.id, dinnerId))
      .run();
  } else {
    if (!resolvedHostUnitId) {
      return err("host_unit_not_resolved");
    }
    const created = createDinner(poll.groupId, resolvedHostUnitId);
    if (!created.ok) {
      return created;
    }
    dinnerId = created.value.id;
    db.update(dinners).set({ startsAt: option.startsAt, status: "scheduled" }).where(eq(dinners.id, dinnerId)).run();
  }
  db.update(polls).set({ lockedAt: new Date().toISOString(), dinnerId }).where(eq(polls.id, pollId)).run();
  return ok({ dinnerId });
}
