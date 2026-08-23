"use client";

export function SeasonSelect({
  seasons,
  current,
  label,
}: {
  seasons: { id: string; slug: string; city: string }[];
  current: string;
  label: string;
}) {
  return (
    <label className="text-sm">
      {label}
      <select
        className="ms-2 rounded border px-2 py-1"
        defaultValue={current}
        onChange={(event) => {
          const params = new URLSearchParams(window.location.search);
          params.set("season", event.target.value);
          window.location.search = params.toString();
        }}
      >
        {seasons.map((season) => (
          <option key={season.id} value={season.id}>
            {season.slug} · {season.city}
          </option>
        ))}
      </select>
    </label>
  );
}
