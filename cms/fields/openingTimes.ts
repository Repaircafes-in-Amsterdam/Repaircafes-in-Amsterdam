import type { DateFieldValidation, Field } from "payload";
import { date as validateDate } from "payload/shared";
import { button } from "./button";
import { type ClosedDuring, getNextClosedDuring } from "../utils/openingDays";
import { describePeriod } from "../utils/rowLabels";
import { getToday } from "../utils/today";
import { rrule } from "./rrule";
import { endTime, time, withSibling } from "./validators";

const dayOnly = {
  date: { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" },
} as const;

/** For a last day, which can't be before the first day in the field with this name. */
export const notBefore =
  (firstDayField: string): DateFieldValidation =>
  (value, options) => {
    const result = validateDate(value, options);
    if (result !== true || !value) return result;

    const first = (options.siblingData as Record<string, unknown>)[
      firstDayField
    ];
    if (!first || new Date(value) >= new Date(String(first))) return true;
    return options.req.i18n.language === "nl"
      ? "De laatste dag kan niet voor de eerste dag zijn"
      : "The last day can't be before the first day";
  };

const closedDuring = (name: ClosedDuring, nl: string, en: string): Field => ({
  name,
  type: "checkbox",
  label: { nl, en },
  defaultValue: false,
  admin: {
    width: "33%",
    // A function, so the dates are still right when the server has been running for a while
    description: ({ i18n }) => {
      const next = getNextClosedDuring(name, getToday());
      return next
        ? (describePeriod(
            { from: next.startDate, until: next.endDate },
            i18n.language,
          ) ?? "")
        : "";
    },
  },
});

export const openingTimesFields: Field[] = [
  {
    name: "openingTimes",
    type: "array",
    label: { nl: "Openingstijden", en: "Opening times" },
    labels: {
      singular: { nl: "Openingstijd", en: "Opening time" },
      plural: { nl: "Openingstijden", en: "Opening times" },
    },
    required: true,
    minRows: 1,
    admin: {
      components: { RowLabel: "/cms/components/RowLabels#OpeningTimeLabel" },
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "rrule",
            type: "text",
            label: { nl: "Dagen (RRule)", en: "Days (RRule)" },
            required: true,
            validate: rrule,
            hooks: {
              beforeChange: [
                ({ value }) =>
                  typeof value === "string"
                    ? value.trim().toUpperCase()
                    : value,
              ],
            },
            admin: {
              width: "60%",
              components: { Error: "/cms/components/RRuleError" },
              placeholder: "FREQ=WEEKLY;BYDAY=TU",
              description: {
                nl: "Elke dinsdag: FREQ=WEEKLY;BYDAY=TU. Elke 1e en 3e dinsdag en laatste zaterdag van de maand: FREQ=MONTHLY;BYDAY=1TU,3TU,-1SA. Dagen: MO, TU, WE, TH, FR, SA, SU.",
                en: "Every Tuesday: FREQ=WEEKLY;BYDAY=TU. Every 1st and 3rd Tuesday and last Saturday of the month: FREQ=MONTHLY;BYDAY=1TU,3TU,-1SA. Days: MO, TU, WE, TH, FR, SA, SU.",
              },
            },
          },
          {
            name: "startTime",
            type: "text",
            label: { nl: "Begintijd", en: "Start time" },
            required: true,
            validate: time,
            admin: { width: "20%", placeholder: "10:00" },
          },
          {
            name: "endTime",
            type: "text",
            label: { nl: "Eindtijd", en: "End time" },
            required: true,
            validate: endTime,
            admin: { width: "20%", placeholder: "16:00" },
          },
        ],
      },
    ],
  },
  {
    name: "closedText",
    type: "textarea",
    label: { nl: "Wanneer gesloten", en: "When closed" },
    localized: true,
    admin: {
      description: {
        nl: "Een simpele omschrijving voor bezoekers, bijvoorbeeld: Juli en augustus. De agenda gebruikt deze tekst niet, maar de gegevens hieronder.",
        en: "A simple description for visitors, for example: July and August. The calendar doesn't use this text, but the details below.",
      },
    },
  },
  {
    name: "closedDuring",
    type: "group",
    label: { nl: "Gesloten tijdens", en: "Closed during" },
    admin: {
      description: {
        nl: "Op officiële feestdagen en oudejaarsdag zijn ze altijd gesloten, behalve op extra data. Bij elke vakantie staat wanneer die de eerstvolgende keer is.",
        en: "They're always closed on public holidays and New Year's Eve, except on extra dates. Each holiday shows when it's next.",
      },
    },
    fields: [
      {
        type: "row",
        fields: [
          closedDuring("autumnHolidays", "Herfstvakantie", "Autumn holidays"),
          closedDuring(
            "christmasHolidays",
            "Kerstvakantie",
            "Christmas holidays",
          ),
          closedDuring(
            "springHolidays",
            "Voorjaarsvakantie",
            "Spring holidays",
          ),
        ],
      },
      {
        type: "row",
        fields: [
          closedDuring("mayHolidays", "Meivakantie", "May holidays"),
          closedDuring("summerHolidays", "Zomervakantie", "Summer holidays"),
          closedDuring("ramadan", "Ramadan", "Ramadan"),
        ],
      },
    ],
  },
  {
    name: "closedPeriods",
    type: "array",
    label: { nl: "Andere gesloten periodes", en: "Other closed periods" },
    labels: {
      singular: { nl: "Periode", en: "Period" },
      plural: { nl: "Periodes", en: "Periods" },
    },
    admin: {
      components: { RowLabel: "/cms/components/RowLabels#PeriodLabel" },
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "from",
            type: "date",
            label: { nl: "Eerste dag", en: "First day" },
            required: true,
            admin: dayOnly,
          },
          {
            name: "until",
            type: "date",
            label: { nl: "Laatste dag", en: "Last day" },
            validate: notBefore("from"),
            admin: {
              ...dayOnly,
              description: {
                nl: "Leeg laten voor één dag",
                en: "Leave empty for a single day",
              },
            },
          },
        ],
      },
      {
        name: "yearly",
        type: "checkbox",
        label: { nl: "Elk jaar", en: "Every year" },
        defaultValue: false,
      },
    ],
  },
  {
    name: "extraDates",
    type: "array",
    label: { nl: "Extra data", en: "Extra dates" },
    labels: {
      singular: { nl: "Extra datum", en: "Extra date" },
      plural: { nl: "Extra data", en: "Extra dates" },
    },
    admin: {
      components: { RowLabel: "/cms/components/RowLabels#DateLabel" },
      description: {
        nl: "Dagen waarop ze ook open zijn. Gaan voor op sluitingen. Zonder tijden gelden die van de eerste openingstijd.",
        en: "Days on which they're also open. These win from closures. Without times, those of the first opening time are used.",
      },
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "date",
            type: "date",
            label: { nl: "Datum", en: "Date" },
            required: true,
            admin: { ...dayOnly, width: "60%" },
          },
          {
            name: "startTime",
            type: "text",
            label: { nl: "Begintijd", en: "Start time" },
            validate: withSibling("endTime", time),
            admin: { width: "20%" },
          },
          {
            name: "endTime",
            type: "text",
            label: { nl: "Eindtijd", en: "End time" },
            validate: withSibling("startTime", endTime),
            admin: { width: "20%" },
          },
        ],
      },
      button("ExtraDateTimes"),
    ],
  },
  {
    // Last, since it shows the result of all fields above
    name: "OpeningsPreview",
    type: "ui",
    admin: {
      components: { Field: "/cms/components/OpeningsPreview" },
      disableBulkEdit: true,
      disableListColumn: true,
    },
  },
];

export const activePeriodFields: Field[] = [
  {
    name: "startDate",
    type: "date",
    label: { nl: "Start op", en: "Starts on" },
    admin: {
      ...dayOnly,
      position: "sidebar",
      description: {
        nl: "Alleen voor een geplande start. Tot dan staat het Repair Café niet op de website.",
        en: "Only for a planned start. Until then the Repair Café isn't on the website.",
      },
    },
  },
  {
    name: "endDate",
    type: "date",
    label: { nl: "Laatste dag", en: "Last day" },
    validate: notBefore("startDate"),
    admin: {
      ...dayOnly,
      position: "sidebar",
      description: {
        nl: "Alleen als ze stoppen. Daarna staat het Repair Café niet meer op de website.",
        en: "Only when they stop. After that the Repair Café is no longer on the website.",
      },
    },
  },
];
