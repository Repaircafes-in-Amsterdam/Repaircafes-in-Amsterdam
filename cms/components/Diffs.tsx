"use client";

import {
  escapeDiffHTML,
  FieldDiffContainer,
  getHTMLDiffComponents,
  unescapeDiffHTML,
  useTranslation,
} from "@payloadcms/ui";
import type { FieldDiffClientProps } from "payload";
import { describeDate, describeOpeningTime } from "../utils/rowLabels";

// How values are shown when comparing versions, for those that aren't readable as they're stored

type Describe = (value: string, language: string) => string | undefined;

function Diff({
  comparisonValue,
  describe,
  field,
  locale,
  nestingLevel,
  versionValue,
}: FieldDiffClientProps & { describe: Describe }) {
  const { i18n } = useTranslation();
  const toHTML = (value: unknown) => {
    const text = typeof value === "string" ? value : "";
    return `<p>${escapeDiffHTML(describe(text, i18n.language) || text)}</p>`;
  };
  const { From, To } = getHTMLDiffComponents({
    fromHTML: toHTML(comparisonValue),
    toHTML: toHTML(versionValue),
    postProcess: unescapeDiffHTML,
    tokenizeByCharacter: false,
  });
  return (
    <FieldDiffContainer
      className="text-diff"
      From={From}
      To={To}
      i18n={i18n}
      label={{ label: "label" in field ? field.label : undefined, locale }}
      nestingLevel={nestingLevel}
    />
  );
}

/** "Elke dinsdag" instead of the repeat rule */
export const OpeningDaysDiff = (props: FieldDiffClientProps) => (
  <Diff
    {...props}
    describe={(rrule, language) => describeOpeningTime({ rrule }, language)}
  />
);

/** Without a time, that's always noon UTC */
export const DayDiff = (props: FieldDiffClientProps) => (
  <Diff
    {...props}
    describe={(date, language) => describeDate({ date }, language)}
  />
);
