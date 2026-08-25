import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import {
  agentKeys,
  auditLogs,
  ballots,
  dinners,
  groups,
  hostUnitMembers,
  hostUnits,
  media,
  memberships,
  people,
  pollOptions,
  polls,
  pollVotes,
  seasons,
  signups,
  tokens,
} from "./db/schema";
import { pickDefaultSeasonId } from "./season";
import { rankHostUnits, type AxisScores } from "./scoring";

export function latestSeasonId(): string | undefined {
  const rows = getDb().select().from(seasons).orderBy(desc(seasons.startsAt)).all();
  return rows[0]?.id;
}

export function listSeasons() {
  return getDb().select().from(seasons).orderBy(desc(seasons.startsAt)).all();
}

export function getSeason(id: string) {
  return getDb().select().from(seasons).where(eq(seasons.id, id)).get();
}

export function resolveSeasonId(requested: string | undefined, locale?: string): string | undefined {
  if (requested && getSeason(requested)) {
    return requested;
  }
  const seasons = listSeasons();
  if (locale) {
    return pickDefaultSeasonId(seasons, locale);
  }
  return latestSeasonId();
}

export function seasonGroups(seasonId: string) {
  return getDb().select().from(groups).where(eq(groups.seasonId, seasonId)).all();
}

export function groupMembers(groupId: string) {
  const db = getDb();
  const mems = db.select().from(memberships).where(eq(memberships.groupId, groupId)).all();
  return mems.map((membership) => {
    const person = db.select().from(people).where(eq(people.id, membership.personId)).get();
    return { membership, person };
  });
}

export function groupAdmins(groupId: string) {
  return groupMembers(groupId).filter((row) => row.membership.role === "group_admin");
}

export function dinnersForGroup(groupId: string) {
  return getDb().select().from(dinners).where(eq(dinners.groupId, groupId)).all();
}

export function nextDinner(groupId: string) {
  const rows = dinnersForGroup(groupId).filter((d) => d.status === "scheduled" || d.status === "polling");
  rows.sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? ""));
  return rows[0];
}

export function mediaForDinner(dinnerId: string) {
  return getDb().select().from(media).where(eq(media.dinnerId, dinnerId)).all();
}

export function ballotsForDinner(dinnerId: string) {
  return getDb().select().from(ballots).where(eq(ballots.dinnerId, dinnerId)).all();
}

export function hostUnitMemberIds(hostUnitId: string): string[] {
  return getDb()
    .select()
    .from(hostUnitMembers)
    .where(eq(hostUnitMembers.hostUnitId, hostUnitId))
    .all()
    .map((row) => row.personId);
}

export function missingBallotPeople(dinnerId: string) {
  const dinner = getDb().select().from(dinners).where(eq(dinners.id, dinnerId)).get();
  if (!dinner) {
    return [];
  }
  const members = groupMembers(dinner.groupId);
  const hosts = new Set(hostUnitMemberIds(dinner.hostUnitId));
  const submitted = new Set(ballotsForDinner(dinnerId).map((b) => b.graderId));
  return members
    .filter((row) => row.person && !hosts.has(row.person.id) && !submitted.has(row.person.id))
    .map((row) => row.person!);
}

export function seasonKpis(seasonId: string) {
  const db = getDb();
  const responses = db.select().from(signups).where(eq(signups.seasonId, seasonId)).all();
  const ungrouped = responses.filter((s) => s.status === "pending").length;
  const groupIds = seasonGroups(seasonId).map((g) => g.id);
  const allDinners = groupIds.flatMap((id) => dinnersForGroup(id));
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;
  const thisWeek = allDinners.filter((d) => {
    if (!d.startsAt) {
      return false;
    }
    const t = new Date(d.startsAt).getTime();
    return t >= now && t <= now + week;
  }).length;
  return { responses: responses.length, ungrouped, thisWeek };
}

export function signupsForSeason(seasonId: string) {
  const db = getDb();
  return db
    .select()
    .from(signups)
    .where(eq(signups.seasonId, seasonId))
    .all()
    .map((signup) => ({
      signup,
      person: db.select().from(people).where(eq(people.id, signup.personId)).get(),
    }));
}

export function getGroup(id: string) {
  return getDb().select().from(groups).where(eq(groups.id, id)).get();
}

export function getDinner(id: string) {
  return getDb().select().from(dinners).where(eq(dinners.id, id)).get();
}

export function getPoll(id: string) {
  return getDb().select().from(polls).where(eq(polls.id, id)).get();
}

export function getPerson(id: string) {
  return getDb().select().from(people).where(eq(people.id, id)).get();
}

export function getSignup(id: string) {
  return getDb().select().from(signups).where(eq(signups.id, id)).get();
}

export function getToken(secret: string) {
  return getDb().select().from(tokens).where(eq(tokens.secret, secret)).get();
}

export function findToken(personId: string, scope: string, foreignId: string) {
  return getDb()
    .select()
    .from(tokens)
    .all()
    .find((row) => row.personId === personId && row.scope === scope && row.foreignId === foreignId);
}

export function requireToken(secret: string | undefined, scope: string, foreignId: string) {
  if (!secret) {
    return null;
  }
  const token = getToken(secret);
  if (!token || token.scope !== scope || token.foreignId !== foreignId) {
    return null;
  }
  return token;
}

export function hostUnitsForGroup(groupId: string) {
  return getDb()
    .select()
    .from(hostUnits)
    .where(eq(hostUnits.groupId, groupId))
    .all()
    .map((unit) => ({ ...unit, memberIds: hostUnitMemberIds(unit.id) }));
}

/** HostUnits in a group that don't yet host any Dinner — candidates for "add a dinner". */
export function hostUnitsWithoutDinner(groupId: string) {
  const hosted = new Set(dinnersForGroup(groupId).map((d) => d.hostUnitId));
  return hostUnitsForGroup(groupId).filter((unit) => !hosted.has(unit.id));
}

/** Group members not yet part of any HostUnit in this group — candidates to pair as a new host. */
export function unassignedHostCandidates(groupId: string) {
  const alreadyHosting = new Set(hostUnitsForGroup(groupId).flatMap((unit) => unit.memberIds));
  return groupMembers(groupId).filter((row) => row.person && !alreadyHosting.has(row.person.id));
}

export function hostNames(hostUnitId: string): string {
  const ids = hostUnitMemberIds(hostUnitId);
  return ids
    .map((id) => getPerson(id)?.name)
    .filter((name): name is string => Boolean(name))
    .join(" & ");
}

export function dietRows(groupId: string) {
  return groupMembers(groupId)
    .map((row) => row.person)
    .filter((person): person is NonNullable<typeof person> => Boolean(person))
    .map((person) => ({ name: person.name, diet: person.diet }));
}

export function pollForGroup(groupId: string) {
  const db = getDb();
  const poll = db.select().from(polls).where(eq(polls.groupId, groupId)).get();
  if (!poll) {
    return null;
  }
  const options = db.select().from(pollOptions).where(eq(pollOptions.pollId, poll.id)).all();
  const votes = options.flatMap((option) =>
    db.select().from(pollVotes).where(eq(pollVotes.optionId, option.id)).all(),
  );
  return { poll, options, votes };
}

export function scoresForGroup(groupId: string) {
  const dinnerRows = dinnersForGroup(groupId);
  const byHost: Record<string, AxisScores[]> = {};
  for (const dinner of dinnerRows) {
    if (dinner.status !== "done" && !dinner.scoresRevealedAt) {
      continue;
    }
    const list = ballotsForDinner(dinner.id).map((b) => ({
      food: b.food,
      hagasha: b.hagasha,
      hospitality: b.hospitality,
      general: b.general,
    }));
    if (!byHost[dinner.hostUnitId]) {
      byHost[dinner.hostUnitId] = [];
    }
    byHost[dinner.hostUnitId].push(...list);
  }
  return rankHostUnits(byHost);
}

export function scoresForDinner(dinnerId: string) {
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return [];
  }
  const list = ballotsForDinner(dinner.id).map((b) => ({
    food: b.food,
    hagasha: b.hagasha,
    hospitality: b.hospitality,
    general: b.general,
  }));
  return rankHostUnits({ [dinner.hostUnitId]: list });
}

export function seasonPeople(seasonId: string) {
  const db = getDb();
  const ids = new Set(
    db
      .select()
      .from(signups)
      .where(eq(signups.seasonId, seasonId))
      .all()
      .map((s) => s.personId),
  );
  return db
    .select()
    .from(people)
    .all()
    .filter((p) => ids.has(p.id));
}

export function listAgentKeys() {
  return getDb().select().from(agentKeys).all();
}

export function insertAudit(entry: {
  agentKeyId?: string;
  action: string;
  seasonId?: string;
  meta?: string;
}) {
  getDb()
    .insert(auditLogs)
    .values({
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      agentKeyId: entry.agentKeyId ?? null,
      action: entry.action,
      seasonId: entry.seasonId ?? null,
      createdAt: new Date().toISOString(),
      meta: entry.meta ?? null,
    })
    .run();
}

export { and, eq };
