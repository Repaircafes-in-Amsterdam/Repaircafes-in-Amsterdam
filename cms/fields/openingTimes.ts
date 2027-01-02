import type { DateFieldValidation, Field } from "payload";
import { date as validateDate } from "payload/shared";
import { button } from "./button";
import { type ClosedDuring, getNextClosedDuring } from "../utils/openingDays";
import { CLOSED_DURING_LABELS, describePeriod } from "../utils/rowLabels";
import { getToday } from "../utils/today";
import { localizedTextarea } from "./localizedTextarea";
import { rrule } from "./rrule";
import { timeFields } from "./times";
import { atLeastOne } from "./validators";

export const dayOnly = {
  date: { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" },
  components: { Diff: "/cms/components/Diffs#DayDiff" },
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

const closedDuring = (name: ClosedDuring): Field => ({
  name,
  type: "checkbox",
  label: CLOSED_DURING_LABELS[name],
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

/** Only shows the labels of the rows at first, so there's an overview. Payload remembers what you open. */
const collapsedRows = (rowLabel: string) => ({
  initCollapsed: true,
  components: {
    RowLabel: `/cms/components/RowLabels#${rowLabel}`,
    beforeInput: ["/cms/components/KeepRowsOpen"],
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
    validate: atLeastOne(
      "Voeg minstens één openingstijd toe",
      "Add at least one opening time",
    ),
    admin: collapsedRows("OpeningTimeLabel"),
    fields: [
      {
        name: "rrule",
        type: "text",
        label: { nl: "Dagen", en: "Days" },
        required: true,
        validate: rrule,
        hooks: {
          beforeChange: [
            ({ value }) =>
              typeof value === "string" ? value.trim().toUpperCase() : value,
          ],
        },
        admin: {
          components: {
            Diff: "/cms/components/Diffs#OpeningDaysDiff",
            Field: "/cms/components/RRuleInput",
          },
          // These are only for rules that aren't possible without knowing about RRules
          placeholder: "FREQ=WEEKLY;BYDAY=TU,TH",
          description: {
            nl: "Elke dinsdag en donderdag: FREQ=WEEKLY;BYDAY=TU,TH. Elke 1e dinsdag en laatste zaterdag van de maand: FREQ=MONTHLY;BYDAY=1TU,-1SA. Dagen: MO, TU, WE, TH, FR, SA, SU.",
            en: "Every Tuesday and Thursday: FREQ=WEEKLY;BYDAY=TU,TH. Every 1st Tuesday and last Saturday of the month: FREQ=MONTHLY;BYDAY=1TU,-1SA. Days: MO, TU, WE, TH, FR, SA, SU.",
          },
        },
      },
      {
        type: "row",
        admin: { className: "opening-time-times" },
        fields: timeFields({ required: true }),
      },
      button("NextOpenings"),
    ],
  },
  {
    type: "collapsible",
    label: { nl: "Gesloten", en: "Closed" },
    admin: {
      initCollapsed: true,
      components: { Label: "/cms/components/RowLabels#ClosedLabel" },
    },
    fields: [
      localizedTextarea({
        name: "closedText",
        label: { nl: "Wanneer gesloten", en: "When closed" },
        admin: {
          description: {
            nl: "Een simpele omschrijving voor bezoekers, bijvoorbeeld: Juli en augustus. De agenda gebruikt deze tekst niet, maar de gegevens hieronder.",
            en: "A simple description for visitors, for example: July and August. The calendar doesn't use this text, but the details below.",
          },
        },
      }),
      {
        name: "closedDuring",
        type: "group",
        label: { nl: "Gesloten tijdens", en: "Closed during" },
        admin: {
          description: {
            nl: "Op officiële feestdagen en oudejaarsdag worden Repair Cafés automatisch gesloten. Selecteer welke vakanties nog meer van toepassing zijn.",
            en: "Repair Cafés are automatically closed on public holidays and New Year's Eve. Select which other holidays apply.",
          },
        },
        fields: [
          {
            type: "row",
            fields: [
              closedDuring("autumnHolidays"),
              closedDuring("christmasHolidays"),
              closedDuring("springHolidays"),
            ],
          },
          {
            type: "row",
            fields: [
              closedDuring("mayHolidays"),
              closedDuring("summerHolidays"),
              closedDuring("ramadan"),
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
        admin: collapsedRows("PeriodLabel"),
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
      ...collapsedRows("DateLabel"),
      description: {
        nl: "Dagen waarop het ook open is, zelfs als het dan eigenlijk gesloten is. Zonder tijden gelden die van de eerste openingstijd.",
        en: "Days on which it's also open, even if it would be closed then. Without times, those of the first opening time are used.",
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
          ...timeFields({ width: "20%" }),
        ],
      },
      button("ExtraDateTimes"),
    ],
  },
  {
    // Hardly ever needed, so the label says what's in it
    type: "collapsible",
    label: { nl: "Start en stop", en: "Start and stop" },
    admin: {
      initCollapsed: true,
      components: { Label: "/cms/components/RowLabels#ActivePeriodLabel" },
    },
    fields: [
      button("ActivePeriodIntro"),
      {
        type: "row",
        fields: [
          {
            name: "startDate",
            type: "date",
            label: { nl: "Eerste dag", en: "First day" },
            admin: {
              ...dayOnly,
              width: "50%",
              description: {
                nl: "Tot deze dag staat het Repair Café niet op de website.",
                en: "Until this day the Repair Café isn't on the website.",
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
              width: "50%",
              description: {
                nl: "Na deze dag staat het Repair Café niet meer op de website.",
                en: "After this day the Repair Café is no longer on the website.",
              },
            },
          },
        ],
      },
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
