import { createTranslator } from "next-intl";
import { TIME_ZONE } from "@/app/constants";
import describeRRules, {
  type OpeningDaysTranslator,
} from "@/app/utils/describeRRules";
import getTimeRange from "@/app/utils/getTimeRange";
import en from "@/messages/en.json";
import nl from "@/messages/nl.json";
import type { Page } from "../payload-types";
import type { ClosedDuring } from "./openingDays";
import { getRichTextWords, isRichText } from "./richText";
import { parseSimpleRule } from "./simpleRule";

// This runs in the browser too, where Temporal isn't always available

type Value = string | null | undefined;

export function getOpeningDaysTranslator(locale: "nl" | "en") {
  return createTranslator({
    locale,
    messages: locale === "nl" ? nl : en,
    namespace: "openingDays",
  }) as OpeningDaysTranslator;
}

/** Like "Elke 1e dinsdag van de maand". Undefined when it's a rule we can't describe, see parseRRule. */
function describeDays(rrule: string, language: string): string | undefined {
  const locale = language === "nl" ? "nl" : "en";
  return describeRRules([rrule], getOpeningDaysTranslator(locale), locale);
}

/** Like "Elke dinsdag 10:00 - 12:00" */
export function describeOpeningTime(
  {
    rrule,
    startTime,
    endTime,
  }: { rrule?: Value; startTime?: Value; endTime?: Value },
  language: string,
): string | undefined {
  // It becomes upper case when it's saved
  const rule = rrule?.trim().toUpperCase();
  if (!rule) return;
  const description = describeDays(rule, language);
  // Still being filled in, for example without a day
  if (!description && parseSimpleRule(rule)) return;
  const days = description ?? rule;
  return startTime || endTime
    ? `${days} ${getTimeRange({ startTime, endTime })}`
    : days;
}

const getFormatter = (
  language: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat =>
  new Intl.DateTimeFormat(language === "nl" ? "nl" : "en-GB", {
    day: "numeric",
    month: "long",
    // Days are stored as noon UTC
    timeZone: "UTC",
    ...options,
  });

function formatDate(
  value: string,
  language: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : getFormatter(language, options).format(date);
}

/** Only repeats the month and year when they differ, like "20 t/m 28 februari 2027" */
function formatDateRange(
  from: string,
  until: string,
  language: string,
  yearly: boolean,
): string {
  const dates = [new Date(from), new Date(until)] as const;
  if (dates.some((date) => Number.isNaN(date.getTime()))) return "";
  // Different years are always shown, so give them the same one (a leap year, for 29 February)
  if (yearly) dates.forEach((date) => date.setUTCFullYear(2000));
  return getFormatter(language, yearly ? {} : { year: "numeric" })
    .formatRange(...dates)
    .replace(/\s*–\s*/, language === "nl" ? " t/m " : " until ");
}

/** Like "dinsdag 5 januari 2027", with the times if it has those */
export function describeDate(
  {
    date,
    startTime,
    endTime,
  }: { date?: Value; startTime?: Value; endTime?: Value },
  language: string,
): string | undefined {
  if (!date) return;
  const day = formatDate(date, language, { weekday: "long", year: "numeric" });
  return startTime || endTime
    ? `${day} ${getTimeRange({ startTime, endTime })}`
    : day;
}

/** Like "1 juli t/m 31 augustus (elk jaar)" */
export function describePeriod(
  {
    from,
    until,
    yearly,
  }: { from?: Value; until?: Value; yearly?: boolean | null },
  language: string,
): string | undefined {
  if (!from) return;
  const isDutch = language === "nl";
  const days = until
    ? formatDateRange(from, until, language, !!yearly)
    : formatDate(from, language, yearly ? {} : { year: "numeric" });
  return yearly ? `${days} (${isDutch ? "elk jaar" : "every year"})` : days;
}

export const CLOSED_DURING_LABELS: Record<
  ClosedDuring,
  { nl: string; en: string }
> = {
  autumnHolidays: { nl: "Herfstvakantie", en: "Autumn holidays" },
  christmasHolidays: { nl: "Kerstvakantie", en: "Christmas holidays" },
  springHolidays: { nl: "Voorjaarsvakantie", en: "Spring holidays" },
  mayHolidays: { nl: "Meivakantie", en: "May holidays" },
  summerHolidays: { nl: "Zomervakantie", en: "Summer holidays" },
  ramadan: { nl: "Ramadan", en: "Ramadan" },
};

/** Like 2027-01-05, in Amsterdam */
const getTodayString = (): string =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date());

/** Like "gestart op 1 maart 2027, stopt na 30 juni 2027" */
export function describeActivePeriod(
  { startDate, endDate }: { startDate?: Value; endDate?: Value },
  language: string,
  today = getTodayString(),
): string {
  const isDutch = language === "nl";
  const format = (day: string) =>
    formatDate(day, language, { year: "numeric" });

  const parts: string[] = [];
  if (startDate) {
    const hasStarted = startDate.slice(0, 10) <= today;
    const verb = isDutch
      ? hasStarted
        ? "gestart op"
        : "start op"
      : hasStarted
        ? "started on"
        : "starts on";
    parts.push(`${verb} ${format(startDate)}`);
  }
  if (endDate) {
    // It's still open on the last day itself
    const hasStopped = endDate.slice(0, 10) < today;
    const verb = isDutch
      ? hasStopped
        ? "gestopt na"
        : "stopt na"
      : hasStopped
        ? "stopped after"
        : "stops after";
    parts.push(`${verb} ${format(endDate)}`);
  }
  if (!parts.length) return isDutch ? "niets gepland" : "nothing planned";
  return parts.join(", ");
}

/**
 * The text for visitors, like "Juli en augustus". Without that what the calendar uses, like
 * "Zomervakantie, 1 periode", so it doesn't look like there's nothing.
 */
export function describeClosed(
  {
    text,
    during,
    numPeriods,
  }: { text?: Value; during: ClosedDuring[]; numPeriods: number },
  language: string,
): string {
  const isDutch = language === "nl";
  const description = text?.trim().replace(/\s+/g, " ");
  if (description) return description;

  const parts = during.map(
    (name) => CLOSED_DURING_LABELS[name][isDutch ? "nl" : "en"],
  );
  if (numPeriods === 1) parts.push(isDutch ? "1 periode" : "1 period");
  if (numPeriods > 1)
    parts.push(`${numPeriods} ${isDutch ? "periodes" : "periods"}`);
  return parts.join(", ") || (isDutch ? "Niets ingevuld" : "Nothing filled in");
}

/** What's in a block of a page, like the start of its text. */
export function describeBlock(
  block: Partial<Page["content"][number]>,
  language: string,
): string | undefined {
  switch (block.blockType) {
    case "text":
      return isRichText(block.text)
        ? getRichTextWords(block.text).slice(0, 100)
        : undefined;
    case "video":
      return block.title ?? undefined;
    case "faq": {
      const count = block.items?.length ?? 0;
      if (language === "nl")
        return `${count} ${count === 1 ? "vraag" : "vragen"}`;
      return `${count} ${count === 1 ? "question" : "questions"}`;
    }
    case "contact":
      return block.email ?? undefined;
  }
}
