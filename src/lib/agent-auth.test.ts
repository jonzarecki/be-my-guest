import { describe, expect, it } from "vitest";
import { hashKey } from "./agent-auth";

describe("agent key hashing", () => {
  it("is stable SHA-256 hex", () => {
    expect(hashKey("bmg_live_test")).toHaveLength(64);
    expect(hashKey("bmg_live_test")).toBe(hashKey("bmg_live_test"));
    expect(hashKey("a")).not.toBe(hashKey("b"));
  });
});
