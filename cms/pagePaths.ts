import { LOCALES } from "@/app/constants";
import { routing } from "@/i18n/routing";

// Collections with their own pages on the website, and where those are
const PATHS = { cafes: "/cafe", festivals: "/festival", pages: "" } as const;

export type CollectionWithPages = keyof typeof PATHS;

/** The ones with organisers and approval. */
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
  "d",
  "events",
  "festival",
  "map",
  "stats",
];

/** The path of a page, without the language: /en/cafe/… uses the same redirect as /cafe/… */
export const getPagePath = (collection: CollectionWithPages, slug: string) =>
  `${PATHS[collection]}/${slug}`;

/** What a path is the page of, in any language. Undefined for the other pages of the website. */
export function parsePagePath(
  path: string,
): { collection: CollectionWithPages; slug: string } | undefined {
  const parts = path.split("/").slice(1);
  if (routing.locales.some((locale) => locale === parts[0])) parts.shift();
  if (parts.length === 1 && parts[0] && !RESERVED_SLUGS.includes(parts[0]))
    return { collection: "pages", slug: parts[0] };
  const [base, slug, ...rest] = parts;
  const collection = collectionsWithPages.find(
    (collection) => PATHS[collection] === `/${base}`,
  );
  if (collection && slug && !rest.length) return { collection, slug };
}
