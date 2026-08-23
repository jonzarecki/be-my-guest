export function formatInZone(iso: string, timeZone: string, locale: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(locale === "he" ? "he-IL" : "en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
