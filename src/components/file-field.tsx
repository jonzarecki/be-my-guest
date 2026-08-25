"use client";

import { useState } from "react";

export function FileField({
  name,
  label,
  choose,
  empty,
}: {
  name: string;
  label: string;
  choose: string;
  empty: string;
}) {
  const [file, setFile] = useState("");
  return (
    <label className="bmg-label cursor-pointer">
      {label ? <span>{label}</span> : null}
      <span className="mt-1 flex items-center gap-3 rounded-xl border border-dashed border-ink/20 bg-cream/40 px-3 py-3">
        <span className="shrink-0 rounded-full bg-terracotta/15 px-3 py-1.5 text-sm font-medium text-terracotta-deep">
          {choose}
        </span>
        <span className="min-w-0 truncate text-sm text-ink/50">{file || empty}</span>
      </span>
      <input
        aria-label={label || choose}
        className="sr-only"
        name={name}
        onChange={(event) => setFile(event.target.files?.[0]?.name ?? "")}
        type="file"
      />
    </label>
  );
}
