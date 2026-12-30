import "server-only";
import type { Config, Page } from "@/cms/payload-types";
import { getSamplePages } from "@/cms/sample-data/pages";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";
import { getPreview } from "./preview";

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

/** What visitors see, also where there's no request to know whether someone is previewing. */
export async function getPublishedPages(locale: string): Promise<Page[]> {
  const cmsLocale = getCmsLocale(locale);
  return hasDatabase() ? findPages(cmsLocale) : getSamplePages(cmsLocale);
}

/**
 * The pages of the CMS, with their texts in the given language. While previewing, the one that's open is
 * the latest draft.
 */
export async function getPages(locale: string): Promise<Page[]> {
  const pages = await getPublishedPages(locale);
  const preview = await getPreview("pages", getCmsLocale(locale));
  return preview
    ? [preview, ...pages.filter(({ id }) => id !== preview.id)]
    : pages;
}

export async function getPage(
  slug: string,
  locale: string,
): Promise<Page | undefined> {
  const pages = await getPages(locale);
  return pages.find((page) => page.slug === slug);
}
