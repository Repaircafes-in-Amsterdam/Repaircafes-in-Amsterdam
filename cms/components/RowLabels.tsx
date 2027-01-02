"use client";

import { getTranslation } from "@payloadcms/translations";
import {
  Pill,
  useConfig,
  useFormFields,
  useRowLabel,
  useTranslation,
} from "@payloadcms/ui";
import type { ClientBlock } from "payload";
import type { FaqBlock, Page } from "../payload-types";
import type { ClosedDuring } from "../utils/openingDays";
import {
  CLOSED_DURING_LABELS,
  describeActivePeriod,
  describeBlock,
  describeClosed,
  describeDate,
  describeOpeningTime,
  describePeriod,
} from "../utils/rowLabels";
import { MissingTranslation } from "./Translations";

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

/** What's in the block with everything about being closed, like "Gesloten: Juli en augustus" */
export function ClosedLabel() {
  const { i18n } = useTranslation();
  const summary = useFormFields(([fields]) =>
    describeClosed(
      {
        text: fields.closedText?.value as string | undefined,
        during: (Object.keys(CLOSED_DURING_LABELS) as ClosedDuring[]).filter(
          (name) => fields[`closedDuring.${name}`]?.value,
        ),
        numPeriods: fields.closedPeriods?.rows?.length ?? 0,
      },
      i18n.language,
    ),
  );
  return (
    <span>
      {i18n.language === "nl" ? "Gesloten" : "Closed"}: {summary}
    </span>
  );
}

/** What's planned, like "Start en stop: start op 1 maart 2027" */
export function ActivePeriodLabel() {
  const { i18n } = useTranslation();
  const summary = useFormFields(([fields]) =>
    describeActivePeriod(
      {
        startDate: fields.startDate?.value as string | null | undefined,
        endDate: fields.endDate?.value as string | null | undefined,
      },
      i18n.language,
    ),
  );
  return (
    <span>
      {i18n.language === "nl" ? "Start en stop" : "Start and stop"}: {summary}
    </span>
  );
}

const FaqQuestion = createRowLabel<FaqBlock["items"][number]>(
  ({ question }) => question,
  { nl: "Vraag", en: "Question" },
);

export function FaqItemLabel() {
  const { path } = useRowLabel();
  return (
    <span className="row-label-with-notice">
      <FaqQuestion />
      <MissingTranslation path={path} />
    </span>
  );
}

/** Like the header Payload gives a block, with what's in it instead of a name. */
export function BlockLabel() {
  const {
    data,
    path,
    rowNumber = 0,
  } = useRowLabel<Page["content"][number] | undefined>();
  const { i18n } = useTranslation();
  const block = usePageBlock(data?.blockType);
  return (
    <span className="row-label-with-notice">
      <span className="blocks-field__block-number">
        {String(rowNumber + 1).padStart(2, "0")}
      </span>
      {block && (
        <Pill
          className={`blocks-field__block-pill blocks-field__block-pill-${block.slug}`}
          pillStyle="white"
          size="small"
        >
          {getTranslation(block.labels!.singular!, i18n)}
        </Pill>
      )}
      <span className="row-label-with-notice__summary">
        {data && describeBlock(data, i18n.language)}
      </span>
      <MissingTranslation path={path} />
    </span>
  );
}

function usePageBlock(blockType?: string): ClientBlock | undefined {
  const { getEntityConfig } = useConfig();
  const { fields } = getEntityConfig({ collectionSlug: "pages" });
  const content = fields.find((field) => field.type === "blocks");
  return content?.blocks.find(({ slug }) => slug === blockType);
}
