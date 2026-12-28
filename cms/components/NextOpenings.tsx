"use client";

import { useTranslation } from "@payloadcms/ui";
import { Fragment } from "react";
import { getByPath } from "../utils/localizedFields";
import useOpeningsPreview from "./useOpeningsPreview";

const NUM_SHOWN = 3;

/** The first days of a single opening time, to check whether it's filled in right. */
export default function NextOpenings({ path }: { path: string }) {
  const { i18n } = useTranslation();
  // Like openingTimes.0, this field is openingTimes.0.NextOpenings
  const row = path.slice(0, path.lastIndexOf("."));
  const { preview, hasFailed } = useOpeningsPreview(
    ({ closedDuring, closedPeriods, startDate, endDate, ...values }) => ({
      openingTimes: [getByPath(values, row) ?? {}],
      closedDuring,
      closedPeriods,
      startDate,
      endDate,
    }),
  );

  const days = (preview?.openings ?? [])
    .filter(({ closedCause }) => !closedCause)
    .slice(0, NUM_SHOWN)
    .map(({ shortDay }) => shortDay);
  // The list below all opening times says so when updating doesn't work
  if (!days.length || hasFailed) return null;
  return (
    <p className="next-openings">
      {i18n.language === "nl" ? "Eerstvolgende keren" : "Next times"}:{" "}
      {days.map((day, index) => (
        <Fragment key={index}>
          {index > 0 && " · "}
          <span>{day}</span>
        </Fragment>
      ))}
    </p>
  );
}
