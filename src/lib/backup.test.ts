import { describe, expect, it } from "vitest";
import { selectBackupIdsToKeep } from "./backup";

const NOW = new Date("2026-08-24T12:00:00.000Z");

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

describe("selectBackupIdsToKeep", () => {
  it("keeps every backup from the last 7 days", () => {
    const records = [
      { id: "a", createdAt: daysAgo(0) },
      { id: "b", createdAt: daysAgo(3) },
      { id: "c", createdAt: daysAgo(6.9) },
    ];
    const keep = selectBackupIdsToKeep(records, NOW);
    expect(keep).toEqual(new Set(["a", "b", "c"]));
  });

  it("keeps at most one backup per day between 7 and 37 days old", () => {
    const records = [
      { id: "morning", createdAt: new Date(NOW.getTime() - 10 * 24 * 60 * 60 * 1000 + 3600_000).toISOString() },
      { id: "evening", createdAt: new Date(NOW.getTime() - 10 * 24 * 60 * 60 * 1000 + 7200_000).toISOString() },
    ];
    const keep = selectBackupIdsToKeep(records, NOW);
    expect(keep.size).toBe(1);
    expect(keep.has("evening")).toBe(true);
  });

  it("drops backups older than 37 days", () => {
    const records = [{ id: "ancient", createdAt: daysAgo(40) }];
    expect(selectBackupIdsToKeep(records, NOW)).toEqual(new Set());
  });

  it("handles an empty list", () => {
    expect(selectBackupIdsToKeep([], NOW)).toEqual(new Set());
  });
});
