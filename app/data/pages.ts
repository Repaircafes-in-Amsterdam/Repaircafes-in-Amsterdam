import "server-only";
import type { Config, Page } from "@/cms/payload-types";
import { getSamplePages } from "@/cms/sample-data/pages";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";

const findPages = cached(
  "pages",
  async (locale: Config["locale"]): Promise<Page[]> => {
    const cms = await getCms();
    const { docs } = await cms.find({
      collection: "pages",
      // Links to other pages only have an id, see getLinkTarget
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

/** The pages of the CMS, with their texts in the given language. */
export async function getPages(locale: string): Promise<Page[]> {
  const cmsLocale = getCmsLocale(locale);
  return hasDatabase() ? findPages(cmsLocale) : getSamplePages(cmsLocale);
}

export async function getPage(
  slug: string,
  locale: string,
): Promise<Page | undefined> {
  const pages = await getPages(locale);
  return pages.find((page) => page.slug === slug);
}
