import { describe, expect, it } from "vitest";
import { pickDefaultSeasonId } from "./season";

const il = { id: "season_il", defaultLocale: "he", startsAt: "2026-10-01" };
const nyc = { id: "season_nyc", defaultLocale: "en", startsAt: "2026-11-01" };

describe("pickDefaultSeasonId", () => {
  it("picks the matching locale even when another season starts later", () => {
    expect(pickDefaultSeasonId([il, nyc], "he")).toBe("season_il");
    expect(pickDefaultSeasonId([il, nyc], "en")).toBe("season_nyc");
  });

  it("falls back to the latest start when no locale matches", () => {
    expect(pickDefaultSeasonId([il, nyc], "fr")).toBe("season_nyc");
  });

  it("returns undefined for an empty list", () => {
    expect(pickDefaultSeasonId([], "he")).toBeUndefined();
  });
});
