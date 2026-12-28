import type { FieldHook, TextareaField } from "payload";
import getTimeRange from "@/app/utils/getTimeRange";
import { managerField } from "../access";
import type { Cafe } from "../payload-types";
import { getOpenings } from "../utils/openingDays";
import { describeDays } from "../utils/rowLabels";
import { formatDay, getToday } from "../utils/today";
import { findRRuleProblem } from "./rrule";

const MONTHS_AHEAD = 12;
const NUM_TIMES = 6;

export function describeOpeningTimes(
  cafe: Parameters<typeof getOpenings>[0],
  language: string,
  today: Temporal.PlainDate,
): string {
  const isDutch = language === "nl";
  // Drafts can have rows that aren't right yet
  const openingTimes = (cafe.openingTimes ?? []).filter(
    ({ rrule }) => rrule && !findRRuleProblem(rrule),
  );

  const lines = openingTimes.map((openingTime) => {
    const days =
      describeDays(openingTime.rrule, language) ??
      (isDutch
        ? "(de website toont hiervan alleen de tijd)"
        : "(the website only shows the time of this one)");
    return `${days} ${getTimeRange(openingTime)}`;
  });

  const days = getOpenings(
    { ...cafe, openingTimes },
    today,
    today.add({ months: MONTHS_AHEAD }),
  )
    .filter(({ closedCause }) => !closedCause)
    .sort(
      (a, b) =>
        Temporal.PlainDate.compare(a.date, b.date) ||
        // Drafts can miss a time
        (a.startTime ?? "").localeCompare(b.startTime ?? ""),
    )
    .slice(0, NUM_TIMES)
    .map(({ date, ...times }) => {
      const day = formatDay(date, isDutch ? "nl" : "en-GB", {
        weekday: "long",
      });
      return `- ${day} ${getTimeRange(times)}`;
    });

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
