import fs from "fs";
import os from "os";
import path from "path";
import { nanoid } from "nanoid";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const tmpDbPath = path.join(os.tmpdir(), `bmg-mutations-test-${nanoid(8)}.sqlite`);
process.env.DATABASE_URL = `file:${tmpDbPath}`;

import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { dinners, groups, hostUnits, memberships, people, pollVotes, seasons } from "./db/schema";
import {
  createDinner,
  createHostUnit,
  createPoll,
  lockPollAndAssignHost,
  resolveHostUnitFromVoters,
  validateHostUnitComposition,
  withDryRunRollback,
} from "./mutations";

describe("validateHostUnitComposition", () => {
  it("requires exactly one person for singles", () => {
    expect(validateHostUnitComposition("singles", ["p1"])).toBeNull();
    expect(validateHostUnitComposition("singles", [])).toBe("singles_needs_one_person");
    expect(validateHostUnitComposition("singles", ["p1", "p2"])).toBe("singles_needs_one_person");
  });

  it("requires exactly two people for a couple", () => {
    expect(validateHostUnitComposition("couple", ["p1", "p2"])).toBeNull();
    expect(validateHostUnitComposition("couple", ["p1"])).toBe("couple_needs_two_people");
  });

  it("rejects duplicate person ids", () => {
    expect(validateHostUnitComposition("couple", ["p1", "p1"])).toBe("duplicate_person");
  });
});

describe("resolveHostUnitFromVoters", () => {
  it("resolves when exactly one host unit's member voted can_host", () => {
    const byUnit = { hu1: ["a", "b"], hu2: ["c"] };
    expect(resolveHostUnitFromVoters(byUnit, ["c"])).toBe("hu2");
  });

  it("returns null when no host unit matches", () => {
    expect(resolveHostUnitFromVoters({ hu1: ["a"] }, ["z"])).toBeNull();
  });

  it("returns null when more than one host unit matches (ambiguous)", () => {
    expect(resolveHostUnitFromVoters({ hu1: ["a"], hu2: ["b"] }, ["a", "b"])).toBeNull();
  });
});

describe("createHostUnit + createDinner + poll lock (integration)", () => {
  const db = getDb();
  const seasonId = "season_test";
  const groupId = "group_test";
  const personA = "person_a";
  const personB = "person_b";

  beforeAll(() => {
    db.insert(seasons)
      .values({
        id: seasonId,
        slug: "test-season",
        city: "Test City",
        timezone: "UTC",
        defaultLocale: "en",
        supportedLocales: "en",
        startsAt: "2026-01-01",
      })
      .run();
    db.insert(groups).values({ id: groupId, seasonId, displayNumber: 1, format: "singles", membershipsLocked: false }).run();
    db.insert(people)
      .values([
        { id: personA, name: "Alex", address: "1 Main St" },
        { id: personB, name: "Blair", address: "2 Main St" },
      ])
      .run();
    db.insert(memberships)
      .values([
        { id: "mem_a", groupId, personId: personA, role: "participant" },
        { id: "mem_b", groupId, personId: personB, role: "participant" },
      ])
      .run();
  });

  afterAll(() => {
    fs.rmSync(tmpDbPath, { force: true });
  });

  it("rejects a host unit with a non-member person", () => {
    expect(createHostUnit(groupId, ["not_a_member"], "singles")).toEqual({
      ok: false,
      error: "person_not_group_member",
    });
  });

  it("creates a singles host unit and a dinner with the host's address", () => {
    const hu = createHostUnit(groupId, [personA], "singles");
    expect(hu.ok).toBe(true);
    if (!hu.ok) return;
    const dinner = createDinner(groupId, hu.value.id);
    expect(dinner.ok).toBe(true);
    if (!dinner.ok) return;
    const row = db.select().from(dinners).where(eq(dinners.id, dinner.value.id)).get();
    expect(row?.address).toBe("1 Main St");
    expect(row?.status).toBe("draft");
  });

  it("locks a poll and assigns the host from the can_host voter", () => {
    const hu = createHostUnit(groupId, [personB], "singles");
    expect(hu.ok).toBe(true);
    if (!hu.ok) return;
    const poll = createPoll(groupId, ["2026-02-01T19:00:00.000Z"]);
    expect(poll.ok).toBe(true);
    if (!poll.ok) return;
    const optionId = poll.value.optionIds[0];
    db.insert(pollVotes).values({ id: "vote_1", optionId, personId: personB, choice: "can_host" }).run();
    const locked = lockPollAndAssignHost(poll.value.id, optionId);
    expect(locked.ok).toBe(true);
    if (!locked.ok) return;
    const dinnerRow = db.select().from(dinners).where(eq(dinners.id, locked.value.dinnerId)).get();
    expect(dinnerRow?.hostUnitId).toBe(hu.value.id);
    expect(dinnerRow?.startsAt).toBe("2026-02-01T19:00:00.000Z");
    expect(dinnerRow?.status).toBe("scheduled");
  });

  it("refuses to lock a poll when the can_host vote is ambiguous across host units", () => {
    const huA = createHostUnit(groupId, [personA], "singles");
    const huB = createHostUnit(groupId, [personB], "singles");
    expect(huA.ok && huB.ok).toBe(true);
    const poll = createPoll(groupId, ["2026-03-01T19:00:00.000Z"]);
    expect(poll.ok).toBe(true);
    if (!poll.ok) return;
    const optionId = poll.value.optionIds[0];
    db.insert(pollVotes).values([
      { id: "vote_amb_a", optionId, personId: personA, choice: "can_host" },
      { id: "vote_amb_b", optionId, personId: personB, choice: "can_host" },
    ]).run();
    const locked = lockPollAndAssignHost(poll.value.id, optionId);
    expect(locked).toEqual({ ok: false, error: "host_unit_not_resolved" });
  });
});

describe("withDryRunRollback", () => {
  const db = getDb();
  const seasonId = "season_dry";
  const groupId = "group_dry";
  const personId = "person_dry";

  beforeAll(() => {
    db.insert(seasons)
      .values({
        id: seasonId,
        slug: "dry-season",
        city: "Dry City",
        timezone: "UTC",
        defaultLocale: "en",
        supportedLocales: "en",
        startsAt: "2026-01-01",
      })
      .run();
    db.insert(groups).values({ id: groupId, seasonId, displayNumber: 1, format: "singles", membershipsLocked: false }).run();
    db.insert(people).values({ id: personId, name: "Dry Runner", address: "1 Dry St" }).run();
    db.insert(memberships).values({ id: "mem_dry", groupId, personId, role: "participant" }).run();
  });

  it("returns the real result but persists nothing", () => {
    const result = withDryRunRollback(() => createHostUnit(groupId, [personId], "singles"));
    expect(result.ok).toBe(true);
    const rows = db.select().from(hostUnits).where(eq(hostUnits.groupId, groupId)).all();
    expect(rows).toEqual([]);
  });
});
