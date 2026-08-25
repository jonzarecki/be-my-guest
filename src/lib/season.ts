export type SeasonForPick = {
  id: string;
  defaultLocale: string;
  startsAt: string;
};

export function pickDefaultSeasonId(seasons: SeasonForPick[], locale: string): string | undefined {
  const match = seasons.filter((s) => s.defaultLocale === locale);
  const pool = match.length > 0 ? match : seasons;
  return [...pool].sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0]?.id;
}
