import type { Event } from "@/app/types";
import getTimeRange from "./getTimeRange";

/** The first day of these events with all of its times, like "Dinsdag 5 januari 10:00 - 12:00 en 14:00 - 17:00" */
export default function describeNextOpening(
  events: Event[],
  locale: string,
): string | undefined {
  const [first] = events;
  if (!first) return;
  const times = events
    .filter(({ dateString }) => dateString === first.dateString)
    .map(getTimeRange);
  return `${first.dateString} ${new Intl.ListFormat(locale).format(times)}`;
}
