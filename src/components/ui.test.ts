import { describe, expect, it } from "vitest";
import {
  adminNavActive,
  choiceButtonClass,
  compareDietName,
  givenName,
  givenNames,
  safeAdminPath,
  scoreCircleClass,
  seasonChangeUrl,
  seasonOptionLabel,
  statusPillClass,
} from "./ui";

describe("statusPillClass", () => {
  it("marks ready vs missing", () => {
    expect(statusPillClass(true)).toContain("bmg-pill-ok");
    expect(statusPillClass(false)).toContain("bmg-pill-missing");
    expect(statusPillClass(false, true)).toContain("bmg-pill-alert");
  });
});

describe("choiceButtonClass", () => {
  it("only marks the selected vote", () => {
    expect(choiceButtonClass("attend_only", false)).toBe("bmg-choice");
    expect(choiceButtonClass("attend_only", true)).toContain("bmg-choice-on-go");
    expect(choiceButtonClass("can_host", true)).toContain("bmg-choice-on-host");
  });
});

describe("adminNavActive", () => {
  it("does not treat nested admin routes as home", () => {
    expect(adminNavActive("/admin", "home")).toBe(true);
    expect(adminNavActive("/admin/registration", "home")).toBe(false);
    expect(adminNavActive("/admin/registration", "registration")).toBe(true);
  });
});

describe("givenName", () => {
  it("keeps the first word for diet-list chrome", () => {
    expect(givenName("תמר כהן")).toBe("תמר");
    expect(givenName("Gil Adler")).toBe("Gil");
  });

  it("joins couple names", () => {
    expect(givenNames("Alex Rivera & Jordan Kim")).toBe("Alex & Jordan");
    expect(givenNames("תמר כהן", " ו")).toBe("תמר");
  });
});

describe("compareDietName", () => {
  it("orders IL diet rows like the guest mock", () => {
    const names = ["נועה לוי", "תמר כהן", "רועי לוי", "בן כהן"];
    expect([...names].sort(compareDietName)).toEqual(["רועי לוי", "בן כהן", "תמר כהן", "נועה לוי"]);
  });
});

describe("seasonOptionLabel", () => {
  it("uses the named season title when the slug is known", () => {
    expect(seasonOptionLabel("il-9", "Tel Aviv", { "il-9": "עונה 9 • ישראל" })).toBe("עונה 9 • ישראל");
  });

  it("falls back to slug and city", () => {
    expect(seasonOptionLabel("paris-1", "Paris", {})).toBe("paris-1 · Paris");
  });
});

describe("seasonChangeUrl", () => {
  it("keeps the current admin page and sets season", () => {
    expect(seasonChangeUrl("/admin/registration", "", "season_nyc")).toBe("/admin/registration?season=season_nyc");
  });

  it("leaves group ops for the season home", () => {
    expect(seasonChangeUrl("/admin/groups/group_nyc_1", "?season=old", "season_il")).toBe("/admin?season=season_il");
  });
});

describe("scoreCircleClass", () => {
  it("stays neutral when not selected", () => {
    expect(scoreCircleClass(3, false)).toContain("border-ink/15");
  });

  it("ramps from terracotta-deep (low) to olive-deep (high) when selected", () => {
    expect(scoreCircleClass(3, true)).toContain("terracotta-deep");
    expect(scoreCircleClass(6, true)).toContain("bg-terracotta");
    expect(scoreCircleClass(6, true)).not.toContain("terracotta-deep");
    expect(scoreCircleClass(9, true)).toContain("olive-deep");
  });
});

describe("safeAdminPath", () => {
  it("allows in-app admin paths only", () => {
    expect(safeAdminPath("/admin/groups/group_il_1")).toBe("/admin/groups/group_il_1");
    expect(safeAdminPath("https://evil.example/admin")).toBeNull();
    expect(safeAdminPath("//evil.example")).toBeNull();
  });
});
