import { describe, expect, it } from "vitest";
import { allAxesChosen } from "./score-row";

describe("rate form gate", () => {
  it("stays closed until every axis is picked", () => {
    expect(allAxesChosen([1, 10, 5, null])).toBe(false);
    expect(allAxesChosen([1, 10, 5, 6])).toBe(true);
  });
});
