import { RC } from "@/app/types";

export type WithOpeningTimes = Pick<RC, "open" | "startTime" | "endTime">;

/** The days and time range per rrule, like { days: "Elke dinsdag", time: "10:00 - 12:00" }. */
export default function getOpeningTimes(rc: WithOpeningTimes, locale: string) {
  return (rc.open[locale] ?? []).map((days, index) => ({
    days,
    time: `${rc.startTime[index] || rc.startTime[0]} - ${rc.endTime[index] || rc.endTime[0]}`,
  }));
}
