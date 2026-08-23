import { describe, expect, it } from "vitest";
import { formatInZone } from "./time";

describe("formatInZone", () => {
  it("shows America/New_York not Israel for an NYC offset", () => {
    const nyc = formatInZone("2026-11-12T19:30:00-05:00", "America/New_York", "en");
    const il = formatInZone("2026-11-12T19:30:00-05:00", "Asia/Jerusalem", "en");
    expect(nyc).not.toBe(il);
    expect(nyc).toMatch(/7:30|19:30/);
  });
});
