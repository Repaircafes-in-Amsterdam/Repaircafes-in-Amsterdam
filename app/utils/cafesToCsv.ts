import { stringify } from "csv-stringify/sync";
import { LOCALES } from "@/app/constants";
import type { Cafe } from "@/cms/payload-types";

/** A Repair Café in one language, with its opening times as text. */
export type CsvCafe = Cafe & { open: string };

type Column = [name: string, getValue: (cafe: CsvCafe) => unknown];

const lines = (cafe: Cafe, field: "rrule" | "startTime" | "endTime") =>
  cafe.openingTimes.map((openingTime) => openingTime[field]).join("\n");

// A fixed list, so a new field in the CMS never ends up in public by accident
const COLUMNS: Column[] = [
  ["name", ({ name }) => name],
  ["slug", ({ slug }) => slug],
  ["address", ({ address }) => address],
  ["postcode", ({ postcode }) => postcode],
  ["city", ({ city }) => city],
  ["district", ({ district }) => district],
  ["latitude", ({ latitude }) => latitude],
  ["longitude", ({ longitude }) => longitude],
  // One line per opening time, in the same order
  ["rrule", (cafe) => lines(cafe, "rrule")],
  ["startTime", (cafe) => lines(cafe, "startTime")],
  ["endTime", (cafe) => lines(cafe, "endTime")],
  ["email", ({ email }) => email],
  ["website", ({ website }) => website],
  ["orgPage", ({ orgPage }) => orgPage],
  ["instagram", ({ instagram }) => instagram],
  ["facebook", ({ facebook }) => facebook],
  ["verified", ({ verified }) => String(!!verified)],
];

const TRANSLATED_COLUMNS: Column[] = [
  ["open", ({ open }) => open],
  ["closed", ({ closedText }) => closedText],
  ["doRepair", ({ doRepair }) => doRepair],
  ["dontRepair", ({ dontRepair }) => dontRepair],
  ["moreInfo", ({ moreInfo }) => moreInfo],
];

/**
 * @param cafes The same Repair Cafés in every language
 * @param lang Only this language, otherwise there's a column per language, like open_nl and open_en
 */
export function cafesToCsv(
  cafes: Record<string, CsvCafe[]>,
  lang?: string | null,
): string {
  const locales = lang && LOCALES.includes(lang) ? [lang] : LOCALES;
  const rows = cafes[locales[0]].map((cafe) => {
    const translations = locales.map((locale) => ({
      suffix: locales.length > 1 ? `_${locale}` : "",
      cafe: cafes[locale].find(({ id }) => id === cafe.id) ?? cafe,
    }));
    return Object.fromEntries([
      ...COLUMNS.map(([name, getValue]) => [name, getValue(cafe)]),
      ...TRANSLATED_COLUMNS.flatMap(([name, getValue]) =>
        translations.map(({ suffix, cafe }) => [name + suffix, getValue(cafe)]),
      ),
    ]);
  });
  return stringify(rows, { header: true });
}
