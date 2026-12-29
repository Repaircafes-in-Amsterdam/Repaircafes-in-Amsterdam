import { routing } from "@/i18n/routing";

// Collections with their own pages on the website, and where those are
const PATHS = { cafes: "/cafe", festivals: "/festival" } as const;

export type CollectionWithPages = keyof typeof PATHS;

export const collectionsWithPages = Object.keys(PATHS) as CollectionWithPages[];

/** The path of a page, without the language: /en/cafe/… uses the same redirect as /cafe/… */
export const getPagePath = (collection: CollectionWithPages, slug: string) =>
  `${PATHS[collection]}/${slug}`;

/** What a path is the page of, in any language. Undefined for other pages. */
export function parsePagePath(
  path: string,
): { collection: CollectionWithPages; slug: string } | undefined {
  const parts = path.split("/").slice(1);
  if (routing.locales.some((locale) => locale === parts[0])) parts.shift();
  const [base, slug, ...rest] = parts;
  const collection = collectionsWithPages.find(
    (collection) => PATHS[collection] === `/${base}`,
  );
  if (collection && slug && !rest.length) return { collection, slug };
}
