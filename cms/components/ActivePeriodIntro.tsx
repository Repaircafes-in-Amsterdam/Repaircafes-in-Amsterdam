"use client";

import { useTranslation } from "@payloadcms/ui";

/** Above the first and last day, so they aren't confused with the opening times. */
export default function ActivePeriodIntro() {
  const { i18n } = useTranslation();
  return (
    <p className="field-description active-period-intro">
      {i18n.language === "nl"
        ? "Optioneel: alleen nodig als het Repair Café als geheel nog moet beginnen of gaat stoppen."
        : "Optional: only needed when the Repair Café as a whole still has to begin or is going to stop."}
    </p>
  );
}
