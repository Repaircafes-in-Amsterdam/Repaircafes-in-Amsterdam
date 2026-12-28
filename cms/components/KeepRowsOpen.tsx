"use client";

import { useField, useForm } from "@payloadcms/ui";
import { useEffect } from "react";

/**
 * Shows nothing, but keeps a new row of a list with initCollapsed open. Payload opens it, but doesn't
 * tell its server so, which then closes the row while you're filling it in.
 */
export default function KeepRowsOpen({ path }: { path: string }) {
  const { rows } = useField({ path, hasRows: true });
  const { dispatchFields } = useForm();

  useEffect(() => {
    if (!rows?.some(({ collapsed }) => collapsed === undefined)) return;
    dispatchFields({
      type: "SET_ALL_ROWS_COLLAPSED",
      path,
      updatedRows: rows.map((row) => ({
        ...row,
        collapsed: row.collapsed ?? false,
      })),
    });
  }, [dispatchFields, path, rows]);

  return null;
}
