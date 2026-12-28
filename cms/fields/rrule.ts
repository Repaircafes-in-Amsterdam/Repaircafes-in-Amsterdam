import type { TextFieldSingleValidation } from "payload";
import parseRRule from "@/app/utils/parseRRule";
import { getOccurrences, parseRule } from "@/app/utils/recurrenceRules";

const FREQUENCIES = ["WEEKLY", "MONTHLY"];

// Reasons to refuse a rule, in the languages of the admin. Short, since it cuts off long ones,
// and without commas, since it splits lists of errors there.
const MESSAGES = {
  invalid: {
    nl: "Dit is geen geldige RRule",
    en: "This isn't a valid RRule",
  },
  frequency: {
    nl: "FREQ moet WEEKLY of MONTHLY zijn",
    en: "FREQ must be WEEKLY or MONTHLY",
  },
  days: {
    nl: "Kies een dag",
    en: "Choose a day",
  },
  weeks: {
    nl: "Kies minstens één week van de maand",
    en: "Choose at least one week of the month",
  },
  // The rules have no start date, so they'd be counted from today
  counting: {
    nl: "INTERVAL/COUNT/UNTIL kan niet",
    en: "INTERVAL/COUNT/UNTIL isn't possible",
  },
  never: {
    nl: "Deze regel komt nooit voor",
    en: "This rule never happens",
  },
  // Valid, but visitors would only see the time, see parseRRule
  indescribable: {
    nl: "De website kan deze regel niet omschrijven",
    en: "The website can't describe this rule",
  },
};

export function findRRuleProblem(
  value: string,
): keyof typeof MESSAGES | undefined {
  try {
    const rule = parseRule(value);
    if (!FREQUENCIES.includes(rule.freq)) return "frequency";
    if ((rule.interval ?? 1) !== 1 || rule.count || rule.until)
      return "counting";
    if (!rule.byDay?.length && !rule.byMonthDay?.length) return "days";
    // Like FREQ=MONTHLY;BYDAY=TU, which would be every Tuesday
    if (
      rule.freq === "MONTHLY" &&
      !rule.bySetPos?.length &&
      rule.byDay?.some((day) => /^[A-Z]+$/.test(day))
    )
      return "weeks";

    const firstDay = Temporal.PlainDate.from("2027-01-01");
    // A leap year, for the 29th of February
    const lastDay = Temporal.PlainDate.from("2028-12-31");
    if (!getOccurrences(value, firstDay, lastDay).length) return "never";

    // It becomes upper case when it's saved
    return parseRRule(value.trim().toUpperCase()) ? undefined : "indescribable";
  } catch {
    return "invalid";
  }
}

/** What's wrong with a rule, in the language of the admin. Undefined when it's right. */
export function describeRRuleProblem(
  value: string,
  language: string,
): string | undefined {
  const problem = findRRuleProblem(value);
  return problem && MESSAGES[problem][language === "nl" ? "nl" : "en"];
}

export const rrule: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (!value) return required ? t("validation:required") : true;
  return describeRRuleProblem(value, i18n.language) ?? true;
};
