import { TIME_ZONE } from "@/app/constants";

// Combines a day with a time from the data (like "9:30") to the moment in Amsterdam.
export default function getDateTime(
  date: Temporal.PlainDate,
  time: string,
): Temporal.ZonedDateTime {
  const [hour, minute] = time.split(":").map(Number);
  return date.toZonedDateTime({
    timeZone: TIME_ZONE,
    plainTime: new Temporal.PlainTime(hour, minute),
  });
}
