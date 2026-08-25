import { describe, expect, it } from "vitest";
import { dinnerParts, formatDateNumeric, formatInZone, googleCalendarTemplateUrl, naiveInZoneToIso, toDatetimeLocalValue } from "./time";

describe("formatInZone", () => {
  it("shows America/New_York not Israel for an NYC offset", () => {
    const nyc = formatInZone("2026-11-12T19:30:00-05:00", "America/New_York", "en");
    const il = formatInZone("2026-11-12T19:30:00-05:00", "Asia/Jerusalem", "en");
    expect(nyc).not.toBe(il);
    expect(nyc).toMatch(/7:30|19:30/);
  });
});

describe("dinnerParts", () => {
  it("splits NYC evening wall time", () => {
    const parts = dinnerParts("2026-11-12T19:30:00-05:00", "America/New_York", "en");
    expect(parts?.time).toMatch(/7:30|19:30/);
    expect(parts?.weekday.toLowerCase()).toContain("thursday");
    expect(parts?.day).toBe("12");
  });

  it("uses a long Hebrew month and a tile weekday without יום", () => {
    const parts = dinnerParts("2026-05-24T19:30:00+03:00", "Asia/Jerusalem", "he");
    expect(parts?.month).toMatch(/מאי/);
    expect(parts?.dayMonth).toMatch(/מאי/);
    expect(parts?.dayMonthYear).toMatch(/2026/);
    expect(parts?.weekdayShort).not.toMatch(/^יום/);
  });
});

describe("formatDateNumeric", () => {
  it("prints a calendar date in the season zone", () => {
    expect(formatDateNumeric("2026-11-12T19:30:00-05:00", "America/New_York", "en")).toMatch(/11/);
  });
});

describe("googleCalendarTemplateUrl", () => {
  it("builds a template link with location", () => {
    const url = googleCalendarTemplateUrl("Be My Guest", "2026-11-12T19:30:00-05:00", "123 Bedford Ave");
    expect(url).toContain("action=TEMPLATE");
    expect(url).toContain("Bedford");
  });
});

describe("datetime-local roundtrip", () => {
  it("keeps NYC wall time", () => {
    const iso = naiveInZoneToIso("2026-11-12T19:30", "America/New_York");
    expect(toDatetimeLocalValue(iso, "America/New_York")).toBe("2026-11-12T19:30");
  });
});
