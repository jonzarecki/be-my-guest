import { describe, expect, it } from "vitest";
import { dirFor, isLocale } from "../i18n/config";

describe("locale dir", () => {
  it("is rtl only for he", () => {
    expect(dirFor("he")).toBe("rtl");
    expect(dirFor("en")).toBe("ltr");
    expect(isLocale("he")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});
