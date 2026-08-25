function localeTag(locale: string): string {
  return locale === "he" ? "he-IL" : "en-US";
}

export function formatInZone(iso: string, timeZone: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(localeTag(locale), {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export type DinnerParts = {
  weekday: string;
  weekdayShort: string;
  day: string;
  month: string;
  dayMonth: string;
  dayMonthYear: string;
  time: string;
};

function stripYomPrefix(value: string): string {
  return value.replace(/^יום\s+/u, "");
}

/** Split a dinner instant into weekday, calendar date, and wall-clock time for guest cards. */
export function dinnerParts(iso: string, timeZone: string, locale: string): DinnerParts | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const tag = localeTag(locale);
  const weekdayLong = new Intl.DateTimeFormat(tag, { timeZone, weekday: "long" }).format(date);
  return {
    weekday: weekdayLong,
    weekdayShort: stripYomPrefix(new Intl.DateTimeFormat(tag, { timeZone, weekday: "short" }).format(date)),
    day: new Intl.DateTimeFormat(tag, { timeZone, day: "numeric" }).format(date),
    month: new Intl.DateTimeFormat(tag, { timeZone, month: "short" }).format(date),
    dayMonth: new Intl.DateTimeFormat(tag, { timeZone, month: "long", day: "numeric" }).format(date),
    dayMonthYear: new Intl.DateTimeFormat(tag, { timeZone, month: "long", day: "numeric", year: "numeric" }).format(date),
    time: new Intl.DateTimeFormat(tag, { timeZone, hour: "numeric", minute: "2-digit" }).format(date),
  };
}

export function formatDateNumeric(iso: string, timeZone: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(localeTag(locale), {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** Google Calendar “add event” template (3-hour dinner). */
export function googleCalendarTemplateUrl(title: string, startIso: string, location: string): string {
  const start = new Date(startIso);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function part(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string {
  return parts.find((item) => item.type === type)?.value ?? "";
}

/** Value for `<input type="datetime-local">` in a season timezone. */
export function toDatetimeLocalValue(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return `${part(parts, "year")}-${part(parts, "month")}-${part(parts, "day")}T${part(parts, "hour")}:${part(parts, "minute")}`;
}

/** Interpret a datetime-local string as wall time in `timeZone`. */
export function naiveInZoneToIso(naive: string, timeZone: string): string {
  if (!naive) {
    return "";
  }
  if (/[zZ]|[+-]\d\d:\d\d$/.test(naive)) {
    return new Date(naive).toISOString();
  }
  const wanted = naive.length === 16 ? naive : naive.slice(0, 16);
  let guess = Date.parse(`${wanted}:00.000Z`);
  for (let step = 0; step < 96; step += 1) {
    const iso = new Date(guess).toISOString();
    if (toDatetimeLocalValue(iso, timeZone) === wanted) {
      return iso;
    }
    guess += 15 * 60 * 1000;
  }
  return new Date(naive).toISOString();
}
