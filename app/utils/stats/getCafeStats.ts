import type { Cafe } from "@/cms/payload-types";
import classifyDay, { type DayBucket } from "./classifyDay";
import classifyDayType, { type DayTypeBucket } from "./classifyDayType";
import { classifyFrequency, type FrequencyBucket } from "./classifyFrequency";
import classifyOutsideOfficeHours, {
  type OutsideOfficeHoursBucket,
} from "./classifyOutsideOfficeHours";
import getCafeOccurrences from "./getCafeOccurrences";

export type CafeStats = {
  frequency: FrequencyBucket;
  day: DayBucket;
  dayType: DayTypeBucket;
  outsideOfficeHours: OutsideOfficeHoursBucket;
  district: string;
};

export default function getCafeStats(cafe: Cafe): CafeStats | null {
  const occurrences = getCafeOccurrences(cafe);

  if (occurrences.length === 0) {
    return null;
  }

  const dates = occurrences.map((occurrence) => occurrence.date);

  return {
    frequency: classifyFrequency(dates),
    day: classifyDay(dates),
    dayType: classifyDayType(dates),
    outsideOfficeHours: classifyOutsideOfficeHours(occurrences),
    district: cafe.district,
  };
}

export function getCafesStats(cafes: Cafe[]): CafeStats[] {
  return cafes
    .map((cafe) => getCafeStats(cafe))
    .filter((stats): stats is CafeStats => stats !== null);
}
