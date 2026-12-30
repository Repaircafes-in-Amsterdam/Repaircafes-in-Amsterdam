import { LOCALES } from "@/app/constants";
import { routing } from "@/i18n/routing";

// Collections with their own pages on the website, and where those are
const PATHS = { cafes: "/cafe", festivals: "/festival", pages: "" } as const;

export type CollectionWithPages = keyof typeof PATHS;

/** The ones with organisers, approval and previews. */
export type OrganisedCollection = Exclude<CollectionWithPages, "pages">;

export const organisedCollections: OrganisedCollection[] = [
  "cafes",
  "festivals",
];

export const collectionsWithPages = Object.keys(PATHS) as CollectionWithPages[];

/** What else the website has at the place of a page, so a page can't have these as its slug. */
export const RESERVED_SLUGS = [
  ...LOCALES,
  "admin",
  "api",
  "cafe",
  "cheatsheet",
  "events",
  "festival",
  "map",
  "stats",
];

/** The path of a page, without the language: /en/cafe/… uses the same redirect as /cafe/… */
export const getPagePath = (collection: CollectionWithPages, slug: string) =>
  `${PATHS[collection]}/${slug}`;

/** What a path is the page of, in any language. Only for what can be previewed, undefined for other pages. */
export function parsePagePath(
  path: string,
): { collection: OrganisedCollection; slug: string } | undefined {
  const parts = path.split("/").slice(1);
  if (routing.locales.some((locale) => locale === parts[0])) parts.shift();
  const [base, slug, ...rest] = parts;
  const collection = collectionsWithPages.find(
    (collection): collection is OrganisedCollection =>
      PATHS[collection] === `/${base}`,
  );
  if (collection && slug && !rest.length) return { collection, slug };
}
