"use client";

import { useForm } from "@payloadcms/ui";
import { useEffect } from "react";

/** Shows nothing, but gives a new extra date the times of the first opening time. */
export default function ExtraDateTimes({ path }: { path: string }) {
  const { dispatchFields, getDataByPath } = useForm();

  useEffect(() => {
    // Like extraDates.0, this field is extraDates.0.ExtraDateTimes
    const row = path.slice(0, path.lastIndexOf("."));
    const getValue = (name: string) => getDataByPath<string>(name);
    // Only new rows. Without times a date that's already there follows the first opening time.
    if (
      ["date", "startTime", "endTime"].some((name) =>
        getValue(`${row}.${name}`),
      )
    )
      return;

    for (const name of ["startTime", "endTime"]) {
      const value = getValue(`openingTimes.0.${name}`);
      if (value)
        dispatchFields({ type: "UPDATE", path: `${row}.${name}`, value });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the row is added
  }, []);

  return null;
}
