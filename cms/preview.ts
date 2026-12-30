import type { CollectionAdminOptions } from "payload";
import { routing } from "@/i18n/routing";
import { type OrganisedCollection, getPagePath } from "./pagePaths";

export const START_PREVIEW_PATH = "/api/preview/start";
export const STOP_PREVIEW_PATH = "/api/preview/stop";

/** Where to preview the latest draft. There's no page yet without a slug, so without a name. */
export function getPreviewUrl(
  collection: OrganisedCollection,
  slug: unknown,
  locale: string,
): string | null {
  if (typeof slug !== "string" || !slug) return null;
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const path = prefix + getPagePath(collection, slug);
  return `${START_PREVIEW_PATH}?${new URLSearchParams({ path })}`;
}

/** Next to the form and in its own tab, in the language that's being edited. */
export const previewIn = (
  collection: OrganisedCollection,
): Pick<CollectionAdminOptions, "livePreview" | "preview"> => ({
  livePreview: {
    url: ({ data, locale }) =>
      getPreviewUrl(collection, data?.slug, locale.code),
    // Payload can't translate these labels
    breakpoints: [
      { name: "mobile", label: "Telefoon", width: 375, height: 667 },
      { name: "tablet", label: "Tablet", width: 768, height: 1024 },
      { name: "desktop", label: "Desktop", width: 1440, height: 900 },
    ],
  },
  preview: (data, { locale }) => getPreviewUrl(collection, data?.slug, locale),
});
