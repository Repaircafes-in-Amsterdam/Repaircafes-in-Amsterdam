import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import nl from "@/messages/nl.json";
import { OpeningDaysTranslator } from "./describeRRules";

export default function createTestTranslator(
  locale: "nl" | "en",
): OpeningDaysTranslator {
  return createTranslator({
    locale,
    messages: { nl, en }[locale],
    namespace: "openingDays",
  }) as OpeningDaysTranslator;
}
