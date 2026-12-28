import {
  useAllFormFields,
  useConfig,
  useDebounce,
  useTranslation,
} from "@payloadcms/ui";
import type { Data } from "payload";
import { reduceFieldsToValues } from "payload/shared";
import { useEffect, useState } from "react";
import type { OpeningsPreview } from "../utils/previewOpenings";

/** The coming openings of what's filled in right now, or of a part of that. */
export default function useOpeningsPreview(
  getSchedule: (values: Data) => Data,
): { preview?: OpeningsPreview; hasFailed: boolean } {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const [fields] = useAllFormFields();
  const [preview, setPreview] = useState<OpeningsPreview>();
  const [hasFailed, setHasFailed] = useState(false);

  // As text, so it only changes when one of these fields does
  const schedule = useDebounce(
    JSON.stringify(getSchedule(reduceFieldsToValues(fields, true))),
    300,
  );
  const url = `${config.serverURL}${config.routes.api}/cafes/preview-openings`;

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(url, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: schedule,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(response.statusText);
        const result: OpeningsPreview = await response.json();
        setPreview(result);
        setHasFailed(false);
      } catch {
        // Aborted when there's something newer to show
        if (!controller.signal.aborted) setHasFailed(true);
      }
    };
    load();
    return () => controller.abort();
  }, [url, schedule, i18n.language]);

  return { preview, hasFailed };
}
