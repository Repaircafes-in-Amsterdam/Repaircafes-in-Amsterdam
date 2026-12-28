"use client";

import { FieldError, useConfig, useDebounce, useField } from "@payloadcms/ui";
import { useEffect, useState } from "react";

/**
 * The error of a rule, already while filling it in. Payload only shows errors after trying to publish,
 * so also not when a draft is refused because of the rule, see cms/hooks/validateDrafts.ts.
 */
export default function RRuleError({
  path,
  showProblem,
}: {
  path: string;
  /** Whether to also show it before trying to publish */
  showProblem: boolean;
}) {
  const { config } = useConfig();
  const { errorMessage, showError, value } = useField<string>({ path });
  const [checked, setChecked] = useState<{ rrule: string; problem?: string }>();
  const rrule = useDebounce(value, 500);
  const url = `${config.serverURL}${config.routes.api}/cafes/check-rrule`;

  useEffect(() => {
    if (!rrule) return;
    const controller = new AbortController();
    const check = async () => {
      try {
        const response = await fetch(
          `${url}?${new URLSearchParams({ rrule })}`,
          { credentials: "include", signal: controller.signal },
        );
        if (!response.ok) return;
        const { problem }: { problem?: string } = await response.json();
        setChecked({ rrule, problem });
      } catch {
        // It's checked again when saving
      }
    };
    check();
    return () => controller.abort();
  }, [url, rrule]);

  const problem = checked?.rrule === value ? checked?.problem : undefined;
  return (
    <FieldError
      message={problem ?? errorMessage}
      showError={showError || (showProblem && !!problem)}
    />
  );
}
