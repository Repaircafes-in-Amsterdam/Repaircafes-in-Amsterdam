import { en } from "@payloadcms/translations/languages/en";
import { nl } from "@payloadcms/translations/languages/nl";
import { expect, it } from "vitest";
import { dutchCorrections, englishCorrections } from "./translations";

const texts = [
  { language: nl, corrections: dutchCorrections },
  { language: en, corrections: englishCorrections },
].flatMap(({ language, corrections }) =>
  Object.entries(corrections).flatMap(([group, texts]) =>
    Object.entries(texts).map(([key, text]) => ({
      code: language.dateFNSKey,
      group,
      key,
      language,
      text,
    })),
  ),
);

// When this fails after updating Payload, a correction isn't needed anymore or has another name
it.each(texts)(
  "still corrects $group:$key ($code)",
  ({ group, key, language, text }) => {
    const original = (
      language.translations as unknown as Record<string, Record<string, string>>
    )[group][key];
    expect(original).toBeTypeOf("string");
    expect(original).not.toBe(text);

    // The same variables, except in the text that wasn't a translation
    const getVariables = (value: string) =>
      (value.match(/{{\w+}}/g) ?? []).toSorted();
    expect(getVariables(text)).toEqual(getVariables(original));
  },
);
