"use client";

import { seasonChangeUrl } from "@/components/ui";

export function SeasonSelect({
  seasons,
  current,
  label,
}: {
  seasons: { id: string; label: string }[];
  current: string;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-ink/60">
      {label}
      <select
        className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-sm text-ink"
        defaultValue={current}
        onChange={(event) => {
          window.location.assign(seasonChangeUrl(window.location.pathname, window.location.search, event.target.value));
        }}
      >
        {seasons.map((season) => (
          <option key={season.id} value={season.id}>
            {season.label}
          </option>
        ))}
      </select>
    </label>
  );
}
