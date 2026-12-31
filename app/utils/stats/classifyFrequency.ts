import { getOccurrenceDates } from "./getCafeOccurrences";

export const FREQUENCY_BUCKET_IDS = [
  "multiplePerWeek",
  "weekly",
  "biweekly",
  "monthly",
  "other",
] as const;

export type FrequencyBucket = (typeof FREQUENCY_BUCKET_IDS)[number];

type FrequencyThreshold = {
  id: FrequencyBucket;
  maxGapDays: number;
};

const FREQUENCY_BUCKETS: FrequencyThreshold[] = [
  { id: "multiplePerWeek", maxGapDays: 6 },
  { id: "weekly", maxGapDays: 10.5 },
  { id: "biweekly", maxGapDays: 20.5 },
  { id: "monthly", maxGapDays: 40 },
  { id: "other", maxGapDays: Infinity },
];

function getAverageGapDays(occurrences: Temporal.PlainDate[]): number | null {
  if (occurrences.length < 2) {
    return null;
  }

  const first = occurrences[0];
  const last = occurrences[occurrences.length - 1];
  return first.until(last).days / (occurrences.length - 1);
}

export function classifyFrequency(
  dates: Temporal.PlainDate[],
): FrequencyBucket {
  const averageGapDays = getAverageGapDays(dates);

  if (averageGapDays === null) {
    return "other";
  }

  for (const bucket of FREQUENCY_BUCKETS) {
    if (averageGapDays <= bucket.maxGapDays) {
      return bucket.id;
    }
  }

  return "other";
}

export default function classifyRRuleFrequency(
  rrules: string[],
): FrequencyBucket {
  return classifyFrequency(getOccurrenceDates(rrules));
}
