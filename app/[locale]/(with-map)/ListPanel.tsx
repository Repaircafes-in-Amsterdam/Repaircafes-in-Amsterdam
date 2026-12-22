"use client";
import DistrictSelect from "@/app/components/DistrictSelect";
import OfficeHoursCheckbox from "@/app/components/OfficeHoursCheckbox";
import { ReactNode } from "react";
import BasePage from "@/app/components/BasePage";
import { useTranslations } from "next-intl";

export default function ListPanel({ children }: { children: ReactNode }) {
  const t = useTranslations("agenda");
  return (
    <BasePage
      showHeader={false}
      title={t("title")}
      side
      // Below xl, hide the agenda while a sub-route page (a cafe or festival) is shown next to it.
      // This is CSS instead of React state (useSelectedLayoutSegment), so the agenda only reappears
      // in the same DOM update that removes the sub-route page. With React state the agenda was shown
      // first, and if the browser laid out that in-between state (for example because the focused
      // back link was removed), its scroll position was lost. See issue #68.
      // Next.js keeps pages you navigated away from in the DOM with an inline "display: none"
      // (React's <Activity>), those don't count.
      className="max-xl:[&:has(~[data-side-panel]:not([style*='display:_none']))]:hidden"
    >
      <div className="flex flex-wrap gap-x-3 gap-y-2 px-3 py-3">
        <DistrictSelect />
        <OfficeHoursCheckbox />
      </div>
      <div className="flex h-px grow flex-col overflow-y-auto">{children}</div>
    </BasePage>
  );
}
