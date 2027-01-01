import { TIME_ZONE } from "@/app/constants";

/** Like "vandaag, 11:20", "gisteren, 16:05" or "28 dec, 09:41". With the year when that's another one. */
export function formatRecent(
  moment: string,
  language: string,
  today: Temporal.PlainDate,
): string {
  const locale = language === "nl" ? "nl" : "en-GB";
  const date = Temporal.Instant.from(moment).toZonedDateTimeISO(TIME_ZONE);
  const day = date.toPlainDate();
  const daysAgo = day.until(today).days;
  const time = date.toPlainTime().toString({ smallestUnit: "minute" });
  const text =
    daysAgo === 0 || daysAgo === 1
      ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
          -daysAgo,
          "day",
        )
      : day.toLocaleString(locale, {
          day: "numeric",
          month: "short",
          year: day.year === today.year ? undefined : "numeric",
        });
  return `${text}, ${time}`;
}
