import "server-only";
import type { Config, Festival } from "@/cms/payload-types";
import { getSampleFestivals } from "@/cms/sample-data/festivals";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";

const findFestivals = cached(
  "festivals",
  async (locale: Config["locale"]): Promise<Festival[]> => {
    const cms = await getCms();
    const { docs } = await cms.find({
      collection: "festivals",
      depth: 0,
      draft: false,
      locale,
      // Get what visitors can see, so no drafts
      overrideAccess: false,
      pagination: false,
      sort: "id",
    });
    return docs;
  },
);

/** The festivals on the website, with their texts in the given language. */
export async function getFestivals(locale: string): Promise<Festival[]> {
  const cmsLocale = getCmsLocale(locale);
  return hasDatabase()
    ? findFestivals(cmsLocale)
    : getSampleFestivals(cmsLocale);
}

export async function getFestival(
  slug: string,
  locale: string,
): Promise<Festival | undefined> {
  const festivals = await getFestivals(locale);
  return festivals.find((festival) => festival.slug === slug);
}
