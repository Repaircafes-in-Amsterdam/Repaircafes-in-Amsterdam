import type { Payload } from "payload";
import { getMenuLinks } from "../menuLinks";
import { inTransaction } from "./inTransaction";

/** Publishes the menu of cms/menuLinks. Needs the pages, and returns false when there's already a menu. */
export async function addMenu(payload: Payload): Promise<boolean> {
  const slug = "menu";
  const { totalDocs } = await payload.countGlobalVersions({
    global: slug,
    overrideAccess: true,
  });
  if (totalDocs) return false;

  const { docs: pages } = await payload.find({
    collection: "pages",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    select: { slug: true },
  });
  const getPageId = (slug: string): number => {
    const page = pages.find((page) => page.slug === slug);
    if (!page)
      throw new Error(`There's no page ${slug}, first run: import-pages`);
    return page.id;
  };

  await inTransaction(payload, async (req) => {
    const { links } = await payload.updateGlobal({
      req,
      slug,
      depth: 0,
      locale: "nl",
      // Publishing also needs the translation below
      draft: true,
      overrideAccess: true,
      data: { links: getMenuLinks("nl", getPageId), _status: "draft" },
    });
    await payload.updateGlobal({
      req,
      slug,
      locale: "en",
      overrideAccess: true,
      data: {
        links: getMenuLinks("en", getPageId).map((link, index) => ({
          ...link,
          id: links[index].id,
        })),
        _status: "published",
      },
    });
  });
  return true;
}
