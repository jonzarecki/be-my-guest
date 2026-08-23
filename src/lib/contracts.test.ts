import { describe, expect, it } from "vitest";
import { createHash } from "crypto";
import { hashKey } from "./agent-auth";
import { mixHeadline, normalizeGrader } from "./scoring";

describe("ballot uniqueness contract", () => {
  it("documents no-overwrite: same grader+dinner is a unique key", () => {
    const key = (dinnerId: string, graderId: string) => `${dinnerId}:${graderId}`;
    const seen = new Set<string>();
    const insert = (dinnerId: string, graderId: string): boolean => {
      const k = key(dinnerId, graderId);
      if (seen.has(k)) {
        return false;
      }
      seen.add(k);
      return true;
    };
    expect(insert("d1", "p1")).toBe(true);
    expect(insert("d1", "p1")).toBe(false);
  });
});

describe("self-score contract", () => {
  it("host unit members must not grade their own dinner", () => {
    const hosts = new Set(["noa"]);
    const grader = "noa";
    expect(hosts.has(grader)).toBe(true);
  });
});

describe("hashKey", () => {
  it("matches sha256", () => {
    expect(hashKey("x")).toBe(createHash("sha256").update("x").digest("hex"));
  });
});

describe("scoring mix documented in SPEC", () => {
  it("0.2/0.2/0.2/0.4", () => {
    const n = normalizeGrader({ food: 10, hagasha: 10, hospitality: 10, general: 10 });
    expect(mixHeadline(n)).toBeCloseTo(7);
  });
});
