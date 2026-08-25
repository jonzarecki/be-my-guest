import fs from "fs";
import os from "os";
import path from "path";
import { nanoid } from "nanoid";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const tmpDbPath = path.join(os.tmpdir(), `bmg-write-routes-test-${nanoid(8)}.sqlite`);
process.env.DATABASE_URL = `file:${tmpDbPath}`;

import { eq } from "drizzle-orm";
import { createAgentKey, hashKey } from "@/lib/agent-auth";
import { getDb } from "@/lib/db";
import { agentKeys, groups, seasons } from "@/lib/db/schema";
import { POST as createGroup } from "./seasons/[id]/groups/route";

const seasonId = "season_write_routes";
const otherSeasonId = "season_other";

function request(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost/api/v1/seasons/${seasonId}/groups`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function keyWithScopes(scopes: string[]): string {
  const { raw } = createAgentKey(`test-${nanoid(4)}`, scopes);
  return raw;
}

function restrictKeyToSeason(rawKey: string, seasonIds: string[]): void {
  getDb()
    .update(agentKeys)
    .set({ seasonIds: seasonIds.join(",") })
    .where(eq(agentKeys.hash, hashKey(rawKey)))
    .run();
}

describe("agent API write routes", () => {
  const db = getDb();

  beforeAll(() => {
    db.insert(seasons)
      .values([
        {
          id: seasonId,
          slug: "write-routes-season",
          city: "Test City",
          timezone: "UTC",
          defaultLocale: "en",
          supportedLocales: "en",
          startsAt: "2026-01-01",
        },
        {
          id: otherSeasonId,
          slug: "other-season",
          city: "Other City",
          timezone: "UTC",
          defaultLocale: "en",
          supportedLocales: "en",
          startsAt: "2026-01-01",
        },
      ])
      .run();
  });

  afterAll(() => {
    fs.rmSync(tmpDbPath, { force: true });
  });

  it("rejects a key without the required scope", async () => {
    const raw = keyWithScopes(["season:read"]);
    const res = await createGroup(request({ format: "singles" }, { authorization: `Bearer ${raw}` }), {
      params: Promise.resolve({ id: seasonId }),
    });
    expect(res.status).toBe(403);
  });

  it("rejects a key whose seasonIds allowlist excludes this season", async () => {
    const raw = keyWithScopes(["groups:write"]);
    restrictKeyToSeason(raw, [otherSeasonId]);
    const res = await createGroup(request({ format: "singles" }, { authorization: `Bearer ${raw}` }), {
      params: Promise.resolve({ id: seasonId }),
    });
    expect(res.status).toBe(403);
  });

  it("creates a group for a properly scoped, allowed key", async () => {
    const raw = keyWithScopes(["groups:write"]);
    const res = await createGroup(request({ format: "singles" }, { authorization: `Bearer ${raw}` }), {
      params: Promise.resolve({ id: seasonId }),
    });
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.ok).toBe(true);
    const rows = db.select().from(groups).where(eq(groups.seasonId, seasonId)).all();
    expect(rows.length).toBe(1);
  });

  it("does not run for real when dryRun is set", async () => {
    const raw = keyWithScopes(["groups:write"]);
    const res = await createGroup(request({ format: "couple", dryRun: true }, { authorization: `Bearer ${raw}` }), {
      params: Promise.resolve({ id: seasonId }),
    });
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.dryRun).toBe(true);
    expect(payload.ok).toBe(true);
    const rows = db.select().from(groups).where(eq(groups.seasonId, seasonId)).all();
    // still just the one group from the previous (real) test — dry run created nothing
    expect(rows.length).toBe(1);
  });

  it("replays the same response for a repeated Idempotency-Key instead of creating twice", async () => {
    const raw = keyWithScopes(["groups:write"]);
    const idemHeaders = { authorization: `Bearer ${raw}`, "idempotency-key": "same-key-123" };
    const first = await createGroup(request({ format: "singles" }, idemHeaders), {
      params: Promise.resolve({ id: seasonId }),
    });
    const before = db.select().from(groups).where(eq(groups.seasonId, seasonId)).all().length;
    const second = await createGroup(request({ format: "singles" }, idemHeaders), {
      params: Promise.resolve({ id: seasonId }),
    });
    const after = db.select().from(groups).where(eq(groups.seasonId, seasonId)).all().length;
    expect(await first.json()).toEqual(await second.json());
    expect(after).toBe(before);
  });
});
