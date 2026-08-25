"use client";

import { useState, type ReactNode } from "react";
import { scoreCircleClass } from "@/components/ui";

export function allAxesChosen(values: Array<number | null>): boolean {
  return values.length === 4 && values.every((value) => value !== null && Number.isInteger(value) && value >= 1 && value <= 10);
}

const AXIS_ACCENTS = {
  food: "bg-terracotta-deep",
  hagasha: "bg-terracotta",
  hospitality: "bg-olive-deep",
  general: "bg-ink",
} as const;

export function ScoreRow({
  name,
  label,
  jokeLow,
  jokeHigh,
  icon,
  onChange,
}: {
  name: keyof typeof AXIS_ACCENTS;
  label: string;
  jokeLow: string;
  jokeHigh: string;
  icon: ReactNode;
  onChange?: (value: number) => void;
}) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <fieldset className="space-y-2">
      <legend className="flex items-center gap-2 font-display text-sm font-semibold text-terracotta-deep">
        <span className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${AXIS_ACCENTS[name]}`}>{icon}</span>
        {label}
      </legend>
      <div className="flex justify-between">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-all duration-150 active:scale-90 ${scoreCircleClass(n, n === value)}`}
            key={n}
            onClick={() => {
              setValue(n);
              onChange?.(n);
            }}
            type="button"
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-ink/45">
        <span>{jokeLow}</span>
        <span>{jokeHigh}</span>
      </div>
      <input name={name} type="hidden" value={value ?? ""} />
    </fieldset>
  );
}
