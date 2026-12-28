import type { TextFieldSingleValidation } from "payload";
import { getOccurrences, parseRule } from "@/app/utils/recurrenceRules";

const FREQUENCIES = ["WEEKLY", "MONTHLY", "YEARLY"];

// Reasons to refuse a rule, in the languages of the admin. Short, since it cuts off long ones.
const MESSAGES = {
  invalid: {
    nl: "Dit is geen geldige RRule",
    en: "This isn't a valid RRule",
  },
  frequency: {
    nl: "FREQ moet WEEKLY, MONTHLY of YEARLY zijn",
    en: "FREQ must be WEEKLY, MONTHLY or YEARLY",
  },
  days: {
    nl: "Geef een dag aan, zoals BYDAY=TU",
    en: "Add a day, like BYDAY=TU",
  },
  // The rules have no start date, so they'd be counted from today
  counting: {
    nl: "INTERVAL, COUNT en UNTIL kunnen niet",
    en: "INTERVAL, COUNT and UNTIL aren't possible",
  },
  never: {
    nl: "Deze regel komt nooit voor",
    en: "This rule never happens",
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

    const firstDay = Temporal.PlainDate.from("2027-01-01");
    // A leap year, for the 29th of February
    const lastDay = Temporal.PlainDate.from("2028-12-31");
    return getOccurrences(value, firstDay, lastDay).length
      ? undefined
      : "never";
  } catch {
    return "invalid";
  }
}

export const rrule: TextFieldSingleValidation = (
  value,
  { required, req: { i18n, t } },
) => {
  if (!value) return required ? t("validation:required") : true;
  const problem = findRRuleProblem(value);
  if (!problem) return true;
  return MESSAGES[problem][i18n.language === "nl" ? "nl" : "en"];
};
