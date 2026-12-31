// The menu the website shows when there's no database.
import { getMenuLinks } from "../menuLinks";
import type { Menu } from "../payload-types";
import { getSamplePages } from "./pages";

export function getSampleMenuLinks(locale: "nl" | "en"): Menu["links"] {
  const pages = getSamplePages(locale);
  return getMenuLinks(
    locale,
    (slug) => pages.find((page) => page.slug === slug)!.id,
  ).map((link, index) => ({ ...link, id: String(index + 1) }));
}
