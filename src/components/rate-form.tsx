"use client";

import { useState, type ReactNode } from "react";
import { submitBallot } from "@/app/actions";
import { allAxesChosen, ScoreRow } from "@/components/score-row";

const AXES = ["food", "hagasha", "hospitality", "general"] as const;

export function RateForm({
  dinnerId,
  token,
  submitLabel,
  warning,
  jokeLow,
  jokeHigh,
  rows,
}: {
  dinnerId: string;
  token: string;
  submitLabel: string;
  warning: ReactNode;
  jokeLow: string;
  jokeHigh: string;
  rows: { name: (typeof AXES)[number]; label: string; icon: ReactNode }[];
}) {
  const [picked, setPicked] = useState<Record<(typeof AXES)[number], number | null>>({
    food: null,
    hagasha: null,
    hospitality: null,
    general: null,
  });
  const ready = allAxesChosen(AXES.map((axis) => picked[axis]));
  return (
    <form
      action={submitBallot}
      className="space-y-6"
      onSubmit={(event) => {
        if (!ready) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="dinnerId" value={dinnerId} />
      <input type="hidden" name="t" value={token} />
      {rows.map((row) => (
        <ScoreRow
          icon={row.icon}
          jokeHigh={jokeHigh}
          jokeLow={jokeLow}
          key={row.name}
          label={row.label}
          name={row.name}
          onChange={(value) => setPicked((current) => ({ ...current, [row.name]: value }))}
        />
      ))}
      {warning}
      <button className="bmg-btn w-full" type="submit">
        {submitLabel}
      </button>
    </form>
  );
}
