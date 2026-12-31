import "server-only";
import type { Config, Menu } from "@/cms/payload-types";
import { getPagePath } from "@/cms/pagePaths";
import { getSampleMenuLinks } from "@/cms/sample-data/menu";
import getOwnPath from "../utils/getOwnPath";
import { cached, getCms, getCmsLocale, hasDatabase } from "./database";
import { getPublishedPages } from "./pages";

export type MenuLink = {
  id: string;
  text: string;
  /** A path without the language for our own pages, otherwise a full link */
  href: string;
  isOwnPage: boolean;
  /** Whether it's also in the top bar on phones */
  onPhones: boolean;
};

const findLinks = cached(
  "menu",
  async (locale: Config["locale"]): Promise<Menu["links"]> => {
    const cms = await getCms();
    const menu = await cms.findGlobal({
      slug: "menu",
      // Pages only have an id, see getMenu
      depth: 0,
      draft: false,
      locale,
      // Only admins can read it, since it can have links to drafts. Those are left out below.
      overrideAccess: true,
    });
    // Without this it's also there after unpublishing it
    return menu._status === "published" ? (menu.links ?? []) : [];
  },
);

/** The links in the menu, with only the ones to pages visitors can see. */
export async function getMenu(locale: string): Promise<MenuLink[]> {
  const cmsLocale = getCmsLocale(locale);
  const [links, pages] = await Promise.all([
    hasDatabase() ? findLinks(cmsLocale) : getSampleMenuLinks(cmsLocale),
    getPublishedPages(locale),
  ]);

  return links.flatMap(({ id, onPhones, page, text, type, url }) => {
    const link = { id: id ?? text, text, onPhones: !!onPhones };
    if (type === "page") {
      const pageId = typeof page === "object" ? page?.id : page;
      const slug = pages.find(({ id }) => id === pageId)?.slug;
      return slug
        ? [{ ...link, href: getPagePath("pages", slug), isOwnPage: true }]
        : [];
    }
    if (!url) return [];
    const path = getOwnPath(url);
    return [{ ...link, href: path ?? url, isOwnPage: !!path }];
  });
}
