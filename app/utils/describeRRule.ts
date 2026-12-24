import parseRRule from "./parseRRule";

/** The translations of the "openingDays" namespace, from useTranslations or getTranslations. */
export type OpeningDaysTranslator = (
  key: string,
  values?: Record<string, string | number>,
) => string;

function getWeekdayName(weekday: number, locale: string) {
  // This runs in the browser too, where Temporal isn't always available. 1 January 2024 was a Monday
  const date = new Date(Date.UTC(2024, 0, weekday));
  return date.toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });
}

/**
 * Describes the days of a repeat rule, like "Elke 1e en 3e dinsdag van de maand".
 * Undefined when we can't describe the rule yet, see parseRRule.
 */
export default function describeRRule(
  rrule: string,
  t: OpeningDaysTranslator,
  locale: string,
): string | undefined {
  const rule = parseRRule(rrule);
  if (!rule) return undefined;

  const list = new Intl.ListFormat(locale);
  const days = rule.days.map(({ weekday, positions }) => {
    const name = getWeekdayName(weekday, locale);
    if (!positions.length) return name;
    const ordinals = positions.map((position) =>
      position === -1 ? t("last") : t("ordinal", { position }),
    );
    return `${list.format(ordinals)} ${name}`;
  });
  return t(rule.frequency, { days: list.format(days) });
}
