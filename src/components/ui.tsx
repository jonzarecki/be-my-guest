export function statusPillClass(ok: boolean, alert = false): string {
  if (ok) {
    return "bmg-pill bmg-pill-ok";
  }
  return alert ? "bmg-pill bmg-pill-alert" : "bmg-pill bmg-pill-missing";
}

export type PollChoice = "can_host" | "attend_only" | "cannot";

export function choiceButtonClass(choice: PollChoice, selected: boolean): string {
  if (!selected) {
    return "bmg-choice";
  }
  if (choice === "can_host") {
    return "bmg-choice bmg-choice-on-host";
  }
  if (choice === "attend_only") {
    return "bmg-choice bmg-choice-on-go";
  }
  return "bmg-choice bmg-choice-on-no";
}

export function asPollChoice(value: string): PollChoice | null {
  if (value === "can_host" || value === "attend_only" || value === "cannot") {
    return value;
  }
  return null;
}

export function adminNavActive(
  pathname: string,
  item: "home" | "registration" | "placement" | "settings",
): boolean {
  if (item === "home") {
    return pathname === "/admin";
  }
  return pathname.startsWith(`/admin/${item}`);
}

export function givenName(full: string): string {
  const part = full.trim().split(/\s+/)[0];
  return part || full;
}

export function givenNames(full: string, separator = " & "): string {
  return full
    .split(/\s*&\s*/)
    .map((part) => givenName(part))
    .join(separator);
}

const HE_DIET_ORDER = ["רועי", "בן", "שחר", "תמר", "דנה", "יואב", "מיכל", "עידן", "גיל", "איתמר", "נועה"];

export function compareDietName(a: string, b: string): number {
  const rank = (name: string): number => {
    const i = HE_DIET_ORDER.indexOf(givenName(name));
    return i === -1 ? HE_DIET_ORDER.length : i;
  };
  const diff = rank(a) - rank(b);
  return diff !== 0 ? diff : a.localeCompare(b, "he");
}

export function seasonOptionLabel(
  slug: string,
  city: string,
  named: Record<string, string>,
): string {
  return named[slug] ?? `${slug} · ${city}`;
}

export function seasonChangeUrl(pathname: string, search: string, seasonId: string): string {
  if (pathname.startsWith("/admin/groups/")) {
    return `/admin?season=${seasonId}`;
  }
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  params.set("season", seasonId);
  return `${pathname}?${params.toString()}`;
}

export function safeAdminPath(value: string): string | null {
  if (!value.startsWith("/admin")) {
    return null;
  }
  if (value.startsWith("//") || value.includes("://")) {
    return null;
  }
  return value;
}

export function scoreCircleClass(value: number, selected: boolean): string {
  if (!selected) {
    return "border border-ink/15 bg-transparent text-ink/55 hover:border-ink/30";
  }
  if (value <= 4) {
    return "bg-terracotta-deep text-white";
  }
  if (value <= 7) {
    return "bg-terracotta text-white";
  }
  return "bg-olive-deep text-white";
}

export function StatusPill({
  ok,
  label,
  ready,
  missing,
  alert,
}: {
  ok: boolean;
  label: string;
  ready?: string;
  missing?: string;
  alert?: boolean;
}) {
  const suffix = ready && missing ? `: ${ok ? ready : missing}` : "";
  return (
    <span className={statusPillClass(ok, alert)}>
      {label}
      {suffix}
    </span>
  );
}

export function ReadyMark({ ok, ready, missing }: { ok: boolean; ready: string; missing: string }) {
  return <span className={statusPillClass(ok)}>{ok ? ready : missing}</span>;
}
