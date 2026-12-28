"use client";

import { Button, useTranslation } from "@payloadcms/ui";
import { useState } from "react";
import useOpeningsPreview from "./useOpeningsPreview";

// Everything that decides when it's open
const FIELDS = [
  "openingTimes",
  "closedDuring",
  "closedPeriods",
  "extraDates",
  "startDate",
  "endDate",
];
const NUM_SHOWN = 10;

/** Like "Gesloten tijdens vakantie: Koningsdag" */
const describeClosed = (cause: string) =>
  `Gesloten ${cause.replace(/^gesloten /, "")}`;

/** The coming openings, like on /events/[slug], of what's filled in right now. */
export default function OpeningsPreview() {
  const { i18n } = useTranslation();
  const { preview, hasFailed } = useOpeningsPreview((values) =>
    Object.fromEntries(FIELDS.map((name) => [name, values[name]])),
  );
  const [showAll, setShowAll] = useState(false);

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  const openings = preview?.openings ?? [];
  const shown = showAll ? openings : openings.slice(0, NUM_SHOWN);

  return (
    <section className="field-type openings-preview">
      <h3>{translate("Eerstvolgende keren", "Next times")}</h3>
      <p className="field-description">
        {translate(
          "Volgens alles wat nu is ingevuld, ook als het nog niet is opgeslagen. Doorgestreept is gesloten.",
          "According to everything filled in now, also when it isn't saved yet. Crossed out means closed.",
        )}
      </p>
      <div role="status">
        {hasFailed && (
          <p className="openings-preview__warning">
            {translate(
              "Bijwerken lukt nu niet, dus dit kan verouderd zijn.",
              "Updating doesn't work right now, so this can be outdated.",
            )}
          </p>
        )}
        {preview?.hasInvalidRule && (
          <p className="openings-preview__warning">
            {translate(
              "Openingstijden die nog niet kloppen staan er niet bij.",
              "Opening times that aren't right yet aren't included.",
            )}
          </p>
        )}
        {!preview && !hasFailed && <p>{translate("Laden…", "Loading…")}</p>}
        {preview && !openings.length && !preview.hasInvalidRule && (
          <p>
            {translate(
              "Niet open in de komende 12 maanden.",
              "Not open in the next 12 months.",
            )}
          </p>
        )}
      </div>
      {shown.length > 0 && (
        <ul>
          {shown.map(({ day, time, closedCause, isExtra }, index) => (
            <li key={index}>
              {closedCause ? (
                <s>
                  {day}, {time}
                </s>
              ) : (
                <>
                  <strong>{day}</strong>, {time}
                </>
              )}
              {closedCause && (
                <span className="openings-preview__reason">
                  {describeClosed(closedCause)}
                </span>
              )}
              {isExtra && (
                <span className="openings-preview__reason">
                  {translate("Extra datum", "Extra date")}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {openings.length > NUM_SHOWN && (
        <Button
          buttonStyle="secondary"
          size="small"
          margin={false}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? translate("Toon minder", "Show less")
            : translate(
                `Toon alle ${openings.length} van de komende 12 maanden`,
                `Show all ${openings.length} of the next 12 months`,
              )}
        </Button>
      )}
    </section>
  );
}
