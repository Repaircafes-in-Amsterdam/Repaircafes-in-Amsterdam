"use client";

import { useRowLabel, useTranslation } from "@payloadcms/ui";
import {
  describeDate,
  describeOpeningTime,
  describePeriod,
} from "../utils/rowLabels";

/** What's in a row of a list, or for example "Datum 01" while that isn't filled in. */
function createRowLabel<Row>(
  describe: (row: Row, language: string) => string | undefined,
  empty: { nl: string; en: string },
) {
  return function RowLabel() {
    const { data, rowNumber = 0 } = useRowLabel<Row>();
    const { i18n } = useTranslation();
    const isDutch = i18n.language === "nl";
    const number = String(rowNumber + 1).padStart(2, "0");
    return (
      <span>
        {(data && describe(data, i18n.language)) ||
          `${isDutch ? empty.nl : empty.en} ${number}`}
      </span>
    );
  };
}

export const OpeningTimeLabel = createRowLabel(describeOpeningTime, {
  nl: "Openingstijd",
  en: "Opening time",
});

export const PeriodLabel = createRowLabel(describePeriod, {
  nl: "Periode",
  en: "Period",
});

export const DateLabel = createRowLabel(describeDate, {
  nl: "Datum",
  en: "Date",
});
