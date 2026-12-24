import type { FieldHook, TextareaField } from "payload";
import { createTranslator } from "next-intl";
import describeRRules from "@/app/utils/describeRRules";
import getTimeRange from "@/app/utils/getTimeRange";
import en from "@/messages/en.json";
import nl from "@/messages/nl.json";
import { managerField } from "../access";
import type { Cafe } from "../payload-types";
import { getOpeningDays } from "../utils/openingDays";
import { formatDay, getToday } from "../utils/today";
import { findRRuleProblem } from "./rrule";

const MONTHS_AHEAD = 12;
const NUM_DAYS = 6;

export function describeOpeningTimes(
  cafe: Parameters<typeof getOpeningDays>[0],
  language: string,
  today: Temporal.PlainDate,
): string {
  const isDutch = language === "nl";
  const locale = isDutch ? "nl" : "en";
  // Drafts can have rows that aren't right yet
  const openingTimes = (cafe.openingTimes ?? []).filter(
    ({ rrule }) => rrule && !findRRuleProblem(rrule),
  );
  const t = createTranslator({
    locale,
    messages: isDutch ? nl : en,
    namespace: "openingDays",
  }) as Parameters<typeof describeRRules>[1];

  const lines = openingTimes.map((openingTime) => {
    const days =
      describeRRules([openingTime.rrule], t, locale) ??
      (isDutch
        ? "(de website toont hiervan alleen de tijd)"
        : "(the website only shows the time of this one)");
    return `${days} ${getTimeRange(openingTime)}`;
  });

  const days = getOpeningDays(
    { ...cafe, openingTimes },
    today,
    today.add({ months: MONTHS_AHEAD }),
  )
    .slice(0, NUM_DAYS)
    .map(
      (day) =>
        `- ${formatDay(day, isDutch ? "nl" : "en-GB", { weekday: "long" })}`,
    );

  return [
    ...lines,
    "",
    days.length
      ? isDutch
        ? "Eerstvolgende keren:"
        : "Next times:"
      : isDutch
        ? `Niet open in de komende ${MONTHS_AHEAD} maanden`
        : `Not open in the next ${MONTHS_AHEAD} months`,
    ...days,
  ]
    .join("\n")
    .trim();
}

const describe: FieldHook<Cafe> = ({ data, findMany, req }) =>
  // It's only shown when editing a single café
  findMany || !data
    ? undefined
    : describeOpeningTimes(data, req.i18n?.language ?? "nl", getToday());

// Calculated, not stored. A field like this needs no admin component of our own.
export const openingTimesPreview: TextareaField = {
  name: "openingTimesPreview",
  type: "textarea",
  virtual: true,
  label: { nl: "Controle", en: "Check" },
  access: { read: managerField },
  admin: {
    readOnly: true,
    disableListColumn: true,
    disableListFilter: true,
    rows: 10,
    description: {
      nl: "Zo komt het op de website. Wordt bijgewerkt als je opslaat, dus bewaar eerst een concept om te controleren.",
      en: "This is how it gets on the website. It's updated when you save, so save a draft first to check it.",
    },
  },
  hooks: { afterRead: [describe] },
};
