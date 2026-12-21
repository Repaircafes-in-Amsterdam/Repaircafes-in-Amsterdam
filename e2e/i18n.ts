import { readFileSync } from "node:fs";

type Messages = { [key: string]: string | Messages };

function load(locale: string): Messages {
  return JSON.parse(
    readFileSync(
      new URL(`../messages/${locale}.json`, import.meta.url),
      "utf8",
    ),
  );
}

const messages: Record<string, Messages> = { nl: load("nl"), en: load("en") };

/**
 * Looks up a text by its key in messages/<locale>.json, like next-intl's t("map.close").
 * Tests find elements by what users see, through these keys, so they keep working when the wording changes.
 */
export function t(key: string, locale = "nl"): string {
  const value = key
    .split(".")
    .reduce<
      string | Messages | undefined
    >((node, part) => (typeof node === "object" ? node[part] : undefined), messages[locale]);
  if (typeof value !== "string") {
    throw new Error(`No message "${key}" in messages/${locale}.json`);
  }
  return value;
}
