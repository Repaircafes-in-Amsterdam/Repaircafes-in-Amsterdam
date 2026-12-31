// The menu as it was before it moved to the CMS. Imported with `npm run import-menu`, and shown when there's
// no database. Changing the menu on the website is done in the CMS, not here.
import type { Menu } from "./payload-types";

type Text = { nl: string; en: string };

const menuLinks: ({ text: Text; onPhones?: boolean } & (
  | { url: string }
  /** The slug of one of cms/pageContents */
  | { page: string }
))[] = [
  { text: { nl: "Agenda", en: "Agenda" }, url: "/", onPhones: true },
  { text: { nl: "Kaart", en: "Map" }, url: "/map", onPhones: true },
  {
    text: { nl: "Over Repair Cafés", en: "About Repair Cafés" },
    page: "repaircafes",
  },
  { text: { nl: "Over ons", en: "About us" }, page: "about" },
];

/** The links like they're in the CMS, with the texts in one language. */
export const getMenuLinks = (
  locale: "nl" | "en",
  getPageId: (slug: string) => number,
): Menu["links"] =>
  menuLinks.map(({ text, onPhones = false, ...link }) => ({
    text: text[locale],
    onPhones,
    ...("page" in link
      ? { type: "page", page: getPageId(link.page) }
      : { type: "url", url: link.url }),
  }));
