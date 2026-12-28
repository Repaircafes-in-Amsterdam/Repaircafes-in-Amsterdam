import { TIME_ZONE } from "@/app/constants";

export const getToday = (): Temporal.PlainDate =>
  Temporal.Now.plainDateISO(TIME_ZONE);

// Payload stores days as noon UTC, like 2027-01-05T12:00:00.000Z
export const toDay = (value: string): Temporal.PlainDate =>
  Temporal.PlainDate.from(value.slice(0, 10));

export const formatDay = (
  day: Temporal.PlainDate,
  language: string,
  options: Intl.DateTimeFormatOptions = {},
): string =>
  day.toLocaleString(language, {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  });
