import type { Cafe } from "@/cms/payload-types";
import { getFullAddress } from "@/app/utils/getAddress";
import lowerCaseFirst from "@/app/utils/lowerCaseFirst";
import { Organization, WithContext } from "schema-dts";

/** The translations of the "cafe" namespace, from useTranslations or getTranslations. */
type CafeTranslator = (key: string, values?: Record<string, string>) => string;

export default function getCafeJsonLd(
  rc: Cafe,
  openingTimes: string,
  t: CafeTranslator,
): WithContext<Organization> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: rc.name,
    description: t("jsonLd.description", {
      district: rc.district,
      openingTimes: lowerCaseFirst(openingTimes),
    }),
    email: rc.email || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: getFullAddress(rc),
      addressLocality: rc.district,
      addressCountry: "NL",
    },
    ...(rc.orgPage ? { url: rc.orgPage } : {}),
  };
}
