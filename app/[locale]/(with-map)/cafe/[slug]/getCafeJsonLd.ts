import { RC } from "@/app/types";
import lowerCaseFirst from "@/app/utils/lowerCaseFirst";
import { Organization, WithContext } from "schema-dts";

/** The translations of the "cafe" namespace, from useTranslations or getTranslations. */
type CafeTranslator = (key: string, values?: Record<string, string>) => string;

export default function getCafeJsonLd(
  rc: RC,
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
    email: rc.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: rc.address + ", Amsterdam",
      addressLocality: rc.district,
      addressCountry: "NL",
    },
    ...(rc.links?.orgPage ? { url: rc.links?.orgPage } : {}),
  };
}
