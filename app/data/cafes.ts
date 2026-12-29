import "server-only";
import getNow from "@/app/utils/getNow";
import { ANY_DATE } from "@/cms/access";
import type { Cafe, Config } from "@/cms/payload-types";
import { getSampleCafes } from "@/cms/sample-data/cafes";
import isActive from "@/cms/utils/isActive";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";
import { getPreview } from "./preview";

const findCafes = cached(
  "cafes",
  // Also the ones that didn't start yet or already stopped. Otherwise the database is needed again
  // every day.
  async (locale: Config["locale"]): Promise<Cafe[]> => {
    const cms = await getCms();
    const { docs } = await cms.find({
      collection: "cafes",
      context: { ...ANY_DATE },
      depth: 0,
      draft: false,
      locale,
      // Get what visitors can see, so no drafts and no internal fields
      overrideAccess: false,
      pagination: false,
    });
    // Not sorted by the database, since the order of capitals and accents depends on its settings
    return docs.sort((a, b) => a.name.localeCompare(b.name, "nl"));
  },
);

/**
 * The Repair Cafés on the website, with their texts in the given language. While previewing, the one
 * whose page is open is the latest draft, also when it isn't on the website (yet).
 */
export async function getCafes(locale: string): Promise<Cafe[]> {
  const cmsLocale = getCmsLocale(locale);
  if (!hasDatabase()) return getSampleCafes(cmsLocale);
  const today = getNow().toPlainDate();
  const cafes = (await findCafes(cmsLocale)).filter((cafe) =>
    isActive(cafe, today),
  );
  const preview = await getPreview("cafes", cmsLocale);
  return preview
    ? [preview, ...cafes.filter(({ id }) => id !== preview.id)]
    : cafes;
}

export async function getCafe(
  slug: string,
  locale: string,
): Promise<Cafe | undefined> {
  const cafes = await getCafes(locale);
  return cafes.find((cafe) => cafe.slug === slug);
}
