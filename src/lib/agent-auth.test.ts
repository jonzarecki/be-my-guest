import { describe, expect, it } from "vitest";
import { consumeRateLimitToken, hashKey, hashRequestBody, sanitizeScopes } from "./agent-auth";

describe("agent key hashing", () => {
  it("is stable SHA-256 hex", () => {
    expect(hashKey("bmg_live_test")).toHaveLength(64);
    expect(hashKey("bmg_live_test")).toBe(hashKey("bmg_live_test"));
    expect(hashKey("a")).not.toBe(hashKey("b"));
  });
});

describe("sanitizeScopes", () => {
  it("keeps only known scopes and drops duplicates", () => {
    expect(sanitizeScopes(["season:read", "season:read", "groups:write"])).toEqual(["season:read", "groups:write"]);
  });

  it("drops unknown scope strings", () => {
    expect(sanitizeScopes(["season:read", "sudo:everything"])).toEqual(["season:read"]);
  });

  it("falls back to read-only scopes when nothing valid was requested", () => {
    expect(sanitizeScopes([])).toEqual(["season:read", "registration:read", "groups:read", "ballots:read", "scores:read"]);
    expect(sanitizeScopes(["not-a-scope"])).toEqual(["season:read", "registration:read", "groups:read", "ballots:read", "scores:read"]);
  });

  it("accepts the new seasons:write and backup:trigger scopes", () => {
    expect(sanitizeScopes(["seasons:write"])).toEqual(["seasons:write"]);
    expect(sanitizeScopes(["backup:trigger"])).toEqual(["backup:trigger"]);
  });
});

describe("hashRequestBody", () => {
  it("is stable for equivalent bodies and differs for different ones", () => {
    expect(hashRequestBody({ a: 1 })).toBe(hashRequestBody({ a: 1 }));
    expect(hashRequestBody({ a: 1 })).not.toBe(hashRequestBody({ a: 2 }));
  });
});

describe("consumeRateLimitToken", () => {
  it("starts with a full bucket and allows a burst up to capacity", () => {
    let bucket;
    let allowed = true;
    for (let i = 0; i < 60; i += 1) {
      const step = consumeRateLimitToken(bucket, 0);
      allowed = step.allowed;
      bucket = step.bucket;
    }
    expect(allowed).toBe(true);
  });

  it("denies the 61st request in the same instant", () => {
    let bucket;
    for (let i = 0; i < 60; i += 1) {
      bucket = consumeRateLimitToken(bucket, 0).bucket;
    }
    const overLimit = consumeRateLimitToken(bucket, 0);
    expect(overLimit.allowed).toBe(false);
  });

  it("refills over time", () => {
    const drained = { tokens: 0, lastRefillMs: 0 };
    const afterOneSecond = consumeRateLimitToken(drained, 1000);
    expect(afterOneSecond.allowed).toBe(true);
  });
});
