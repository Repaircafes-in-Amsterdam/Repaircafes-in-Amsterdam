import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import nl from "@/messages/nl.json";
import { OpeningDaysTranslator } from "./describeRRules";

export default function createTestTranslator(
  locale: "nl" | "en",
  namespace: "openingDays" | "cafe" = "openingDays",
): OpeningDaysTranslator {
  return createTranslator({
    locale,
    messages: { nl, en }[locale],
    namespace,
  }) as OpeningDaysTranslator;
}
