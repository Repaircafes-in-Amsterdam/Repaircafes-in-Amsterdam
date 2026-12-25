import "server-only";
import getNow from "@/app/utils/getNow";
import type { Cafe, Config } from "@/cms/payload-types";
import { getSampleCafes } from "@/cms/sample-data/cafes";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";

const findCafes = cached(
  "cafes",
  // Cafés can start or stop on a date. The day is only here to look them up again every day.
  async (locale: Config["locale"], _day: string): Promise<Cafe[]> => {
    const cms = await getCms();
    const { docs } = await cms.find({
      collection: "cafes",
      depth: 0,
      draft: false,
      locale,
      // Get what visitors can see: no hidden cafés and no internal fields
      overrideAccess: false,
      pagination: false,
    });
    // Not sorted by the database, since the order of capitals and accents depends on its settings
    return docs.sort((a, b) => a.name.localeCompare(b.name, "nl"));
  },
);

/** The Repair Cafés on the website, with their texts in the given language. */
export async function getCafes(locale: string): Promise<Cafe[]> {
  const cmsLocale = getCmsLocale(locale);
  return hasDatabase()
    ? findCafes(cmsLocale, getNow().toPlainDate().toString())
    : getSampleCafes(cmsLocale);
}

export async function getCafe(
  slug: string,
  locale: string,
): Promise<Cafe | undefined> {
  const cafes = await getCafes(locale);
  return cafes.find((cafe) => cafe.slug === slug);
}
