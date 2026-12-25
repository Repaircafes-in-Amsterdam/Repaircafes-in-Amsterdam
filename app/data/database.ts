import "server-only";
import { unstable_cache } from "next/cache";
import { hasLocale } from "next-intl";
import type { Payload } from "payload";
import type { CacheTag } from "@/cms/hooks/revalidate";
import type { Config } from "@/cms/payload-types";
import { routing } from "@/i18n/routing";

// Without a database the website shows made-up data (see cms/sample-data)
export const hasDatabase = () => !!process.env.DATABASE_URL;

// Only loads Payload when it's needed
export async function getCms(): Promise<Payload> {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"),
    import("@/payload.config"),
  ]);
  return getPayload({ config });
}

// The locale can come from the browser (getEvents is a server action), so don't trust it
export const getCmsLocale = (locale: string) =>
  (hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale) as Config["locale"];

/**
 * Remembers what comes from the database, so not every visit has to wait for it. The one at Neon goes
 * to sleep when it isn't used. Changes in the admin that visitors can see clear it, see
 * cms/hooks/revalidate.ts. Changes from outside the website, like an import, only show up after
 * publishing something or a new deployment.
 */
export function cached<Args extends unknown[], Result>(
  tag: CacheTag,
  getData: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  // Always up to date while developing, also after restoring a backup
  if (process.env.NODE_ENV === "development") return getData;
  return unstable_cache(
    getData,
    // The cache outlives a deployment, but the new code can expect other fields
    [tag, process.env.VERCEL_DEPLOYMENT_ID ?? ""],
    { tags: [tag], revalidate: false },
  );
}
