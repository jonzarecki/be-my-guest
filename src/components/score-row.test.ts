import { describe, expect, it } from "vitest";
import { allAxesChosen } from "./score-row";

describe("allAxesChosen", () => {
  it("requires four 1–10 scores before submit", () => {
    expect(allAxesChosen([null, null, null, null])).toBe(false);
    expect(allAxesChosen([7, 7, 7, null])).toBe(false);
    expect(allAxesChosen([8, 7, 8, 8])).toBe(true);
  });
});
