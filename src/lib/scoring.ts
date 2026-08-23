export type AxisScores = {
  food: number;
  hagasha: number;
  hospitality: number;
  general: number;
};

const AXES = ["food", "hagasha", "hospitality", "general"] as const;

/** Per-grader: scale non-zero marks so their mean is 7. Zeros stay zero. */
export function normalizeGrader(scores: AxisScores): AxisScores {
  const nonzero = AXES.map((axis) => scores[axis]).filter((value) => value !== 0);
  if (nonzero.length === 0) {
    return { food: 0, hagasha: 0, hospitality: 0, general: 0 };
  }
  const mean = nonzero.reduce((sum, value) => sum + value, 0) / nonzero.length;
  const factor = 7 / mean;
  const scale = (value: number): number => (value === 0 ? 0 : value * factor);
  return {
    food: scale(scores.food),
    hagasha: scale(scores.hagasha),
    hospitality: scale(scores.hospitality),
    general: scale(scores.general),
  };
}

/** Headline mix matching the Streamlit season formula. */
export function mixHeadline(scores: AxisScores): number {
  return (
    0.2 * scores.food +
    0.2 * scores.hagasha +
    0.2 * scores.hospitality +
    0.4 * scores.general
  );
}

export function averageAxes(ballots: AxisScores[]): AxisScores {
  if (ballots.length === 0) {
    return { food: 0, hagasha: 0, hospitality: 0, general: 0 };
  }
  const sum: AxisScores = { food: 0, hagasha: 0, hospitality: 0, general: 0 };
  for (const ballot of ballots) {
    for (const axis of AXES) {
      sum[axis] += ballot[axis];
    }
  }
  const n = ballots.length;
  return {
    food: sum.food / n,
    hagasha: sum.hagasha / n,
    hospitality: sum.hospitality / n,
    general: sum.general / n,
  };
}

/** One HostUnit: normalize each grader, average axes, then mix. */
export function scoreHostUnit(ballots: AxisScores[]): {
  axes: AxisScores;
  headline: number;
} {
  const normalized = ballots.map(normalizeGrader);
  const axes = averageAxes(normalized);
  return { axes, headline: mixHeadline(axes) };
}

export type RankedHostUnit = {
  hostUnitId: string;
  axes: AxisScores;
  headline: number;
};

export function rankHostUnits(
  byHostUnit: Record<string, AxisScores[]>,
): RankedHostUnit[] {
  return Object.entries(byHostUnit)
    .map(([hostUnitId, ballots]) => {
      const scored = scoreHostUnit(ballots);
      return { hostUnitId, ...scored };
    })
    .sort((a, b) => b.headline - a.headline);
}
