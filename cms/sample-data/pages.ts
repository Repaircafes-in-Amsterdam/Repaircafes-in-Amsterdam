// The pages the website shows when there's no database.
import { pageContents, pickLocale } from "../pageContents";
import type { Page } from "../payload-types";

export function getSamplePages(locale: "nl" | "en"): Page[] {
  // Any moment will do
  const createdAt = "2026-01-01T12:00:00.000Z";
  const getId = (slug: string) =>
    pageContents.findIndex((page) => page.slug === slug) + 1;
  return pageContents.map(({ slug, title, description, getContent }) => ({
    id: getId(slug),
    slug,
    title: title[locale],
    description: description[locale],
    content: pickLocale(getContent(getId), locale) as Page["content"],
    _status: "published",
    createdAt,
    updatedAt: createdAt,
  }));
}
