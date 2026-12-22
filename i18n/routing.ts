import { defineRouting } from "next-intl/routing";
import { LOCALES } from "@/app/constants";

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: LOCALES[0],
  localePrefix: "as-needed",
});
