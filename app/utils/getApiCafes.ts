import { getTranslations } from "next-intl/server";
import { LOCALES } from "@/app/constants";
import { getCafes } from "@/app/data/cafes";
import { ApiCafe } from "@/app/types";
import getOpeningTimesText from "./getOpeningTimesText";

/** The cafes for the public API, which adds the opening times as texts in every language. */
export default async function getApiCafes(): Promise<ApiCafe[]> {
  const translators = await Promise.all(
    LOCALES.map(async (locale) => ({
      locale,
      t: await getTranslations({ locale, namespace: "openingDays" }),
    })),
  );
  const cafes = await getCafes();
  return cafes.map(({ name, address, ...rc }) => ({
    // Keeps the order of the CSV columns
    name,
    address,
    open: Object.fromEntries(
      translators.map(({ locale, t }) => [
        locale,
        getOpeningTimesText(rc, t, locale),
      ]),
    ),
    ...rc,
  }));
}
