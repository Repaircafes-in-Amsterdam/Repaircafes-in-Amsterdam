"use client";

import { useConfig, useForm, useTranslation } from "@payloadcms/ui";
import { useState } from "react";
import type { Values } from "../lookup/applyFound";

type Status = "idle" | "loading" | "done" | "invalid" | "notFound" | "failed";

/** Asks one of the lookup endpoints, and fills in fields of the form. */
export function useLookup<Result>(path: string) {
  const { config } = useConfig();
  const { dispatchFields, setModified } = useForm();
  const { i18n } = useTranslation();
  const [status, setStatus] = useState<Status>("idle");

  const lookup = async (
    params: Record<string, string>,
  ): Promise<Result | undefined> => {
    setStatus("loading");
    try {
      const response = await fetch(
        `${config.serverURL}${config.routes.api}/cafes/${path}?${new URLSearchParams(params)}`,
        { credentials: "include" },
      );
      if (response.ok) {
        const result: Result = await response.json();
        setStatus("done");
        return result;
      }
      setStatus(
        response.status === 400
          ? "invalid"
          : response.status === 404
            ? "notFound"
            : "failed",
      );
    } catch {
      setStatus("failed");
    }
  };

  const fillIn = (values: Values) => {
    const entries = Object.entries(values);
    for (const [name, value] of entries)
      dispatchFields({ type: "UPDATE", path: name, value });
    if (entries.length) setModified(true);
  };

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  return { status, lookup, fillIn, translate };
}
