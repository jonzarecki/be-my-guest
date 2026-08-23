import { describe, expect, it } from "vitest";
import {
  mixHeadline,
  normalizeGrader,
  rankHostUnits,
  scoreHostUnit,
} from "./scoring";

describe("normalizeGrader", () => {
  it("leaves a mean-7 grader unchanged", () => {
    expect(normalizeGrader({ food: 7, hagasha: 7, hospitality: 7, general: 7 })).toEqual({
      food: 7,
      hagasha: 7,
      hospitality: 7,
      general: 7,
    });
  });

  it("scales a harsh/generous grader so non-zero marks average 7", () => {
    const generous = normalizeGrader({ food: 10, hagasha: 10, hospitality: 10, general: 10 });
    expect(generous.food).toBeCloseTo(7);
    expect(generous.general).toBeCloseTo(7);
    const harsh = normalizeGrader({ food: 5, hagasha: 5, hospitality: 5, general: 5 });
    expect(harsh.food).toBeCloseTo(7);
  });

  it("excludes zeros from the mean", () => {
    const scaled = normalizeGrader({ food: 10, hagasha: 0, hospitality: 10, general: 10 });
    expect(scaled.hagasha).toBe(0);
    expect(scaled.food).toBeCloseTo(7);
  });
});

describe("mixHeadline", () => {
  it("weights general at 0.4 and the rest at 0.2", () => {
    expect(mixHeadline({ food: 10, hagasha: 10, hospitality: 10, general: 0 })).toBeCloseTo(6);
    expect(mixHeadline({ food: 0, hagasha: 0, hospitality: 0, general: 10 })).toBeCloseTo(4);
  });
});

describe("scoreHostUnit", () => {
  it("averages two partner ballots for a couple HostUnit", () => {
    const { headline } = scoreHostUnit([
      { food: 8, hagasha: 8, hospitality: 8, general: 8 },
      { food: 6, hagasha: 6, hospitality: 6, general: 6 },
    ]);
    expect(headline).toBeCloseTo(7);
  });
});

describe("rankHostUnits", () => {
  it("orders by mixed headline after normalize-to-7", () => {
    const ranked = rankHostUnits({
      couple: [{ food: 8, hagasha: 8, hospitality: 8, general: 10 }],
      single: [{ food: 4, hagasha: 4, hospitality: 4, general: 4 }],
    });
    expect(ranked[0]?.hostUnitId).toBe("couple");
    expect(ranked[1]?.hostUnitId).toBe("single");
    expect(ranked[0]?.headline).toBeGreaterThan(ranked[1]?.headline ?? 0);
  });
});
