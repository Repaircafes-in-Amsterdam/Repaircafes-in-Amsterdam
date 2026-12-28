import groupBy from "lodash/groupBy";
import joinSentences from "./joinSentences";
import parseRRule, { mergeDays, ParsedRRule } from "./parseRRule";

/** The translations of the "openingDays" namespace, from useTranslations or getTranslations. */
export type OpeningDaysTranslator = (
  key: string,
  values?: Record<string, string | number>,
) => string;

/** From 1 (Monday) to 7 (Sunday) */
export function getWeekdayName(weekday: number, locale: string) {
  // This runs in the browser too, where Temporal isn't always available. 1 January 2024 was a Monday
  const date = new Date(Date.UTC(2024, 0, weekday));
  return date.toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });
}

function describeRule(
  { frequency, days }: ParsedRRule,
  t: OpeningDaysTranslator,
  locale: string,
) {
  const list = new Intl.ListFormat(locale);
  const names = days.map(({ weekday, positions }) => {
    const name = getWeekdayName(weekday, locale);
    if (!positions.length) return name;
    const ordinals = positions.map((position) =>
      position === -1 ? t("last") : t("ordinal", { position }),
    );
    return `${list.format(ordinals)} ${name}`;
  });
  return t(frequency, { days: list.format(names) });
}

/**
 * Describes the days of repeat rules, like "Elke 1e en 3e dinsdag van de maand".
 * Rules with the same frequency are combined, others are listed: "Elke dinsdag en elke 1e zaterdag van de maand".
 * Undefined when there's a rule we can't describe yet, see parseRRule.
 */
export default function describeRRules(
  rrules: string[],
  t: OpeningDaysTranslator,
  locale: string,
): string | undefined {
  const rules = rrules.map(parseRRule);
  if (!rules.every((rule) => rule !== undefined)) return undefined;

  const texts = Object.values(groupBy(rules, "frequency")).map((sameRules) => {
    const days = mergeDays(sameRules.flatMap((rule) => rule.days));
    return describeRule({ ...sameRules[0], days }, t, locale);
  });
  return joinSentences(texts, locale);
}
