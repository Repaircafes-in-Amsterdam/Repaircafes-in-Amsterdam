import { nl } from "@payloadcms/translations/languages/nl";
import { expect, it } from "vitest";
import { dutchCorrections } from "./translations";

const texts = Object.entries(dutchCorrections).flatMap(([group, corrections]) =>
  Object.entries(corrections).map(([key, text]) => ({ group, key, text })),
);

// When this fails after updating Payload, a correction isn't needed anymore or has another name
it.each(texts)("still corrects $group:$key", ({ group, key, text }) => {
  const original = (
    nl.translations as unknown as Record<string, Record<string, string>>
  )[group][key];
  expect(original).toBeTypeOf("string");
  expect(original).not.toBe(text);

  // The same variables, except in the text that wasn't a translation
  const getVariables = (value: string) =>
    (value.match(/{{\w+}}/g) ?? []).toSorted();
  expect(getVariables(text)).toEqual(getVariables(original));
});
