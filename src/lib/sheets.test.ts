import { describe, expect, it } from "vitest";
import { demoRowsIl, fetchFormRows } from "./sheets";

describe("form rows", () => {
  it("requires address on demo rows", () => {
    expect(demoRowsIl.every((row) => row.address.length > 0)).toBe(true);
  });

  it("uses demo source without Google credentials", async () => {
    const { source, rows } = await fetchFormRows("demo-sheet-il");
    expect(source).toBe("demo");
    expect(rows.length).toBeGreaterThan(0);
  });
});
