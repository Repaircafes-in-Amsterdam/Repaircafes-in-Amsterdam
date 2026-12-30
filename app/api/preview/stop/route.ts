import { draftMode } from "next/headers";
import { getSafeRedirect } from "payload/shared";
import { getCafe } from "@/app/data/cafes";
import { getFestival } from "@/app/data/festivals";
import { getPage } from "@/app/data/pages";
import { parsePagePath } from "@/cms/pagePaths";
import { routing } from "@/i18n/routing";

const FIND = { cafes: getCafe, festivals: getFestival, pages: getPage };

/** Stops previewing and goes back to the page of `path`, or to the homepage when visitors don't have it. */
export async function POST(request: Request) {
  (await draftMode()).disable();

  const path = getSafeRedirect({
    redirectTo: String((await request.formData()).get("path")),
    fallbackTo: "/",
  });
  const page = parsePagePath(path);
  const exists =
    !page || (await FIND[page.collection](page.slug, routing.defaultLocale));
  const locale = routing.locales.find((locale) =>
    path.startsWith(`/${locale}/`),
  );
  // 303, so the browser gets the page instead of posting to it. A new page also forgets the drafts
  // that the browser remembers.
  return new Response(null, {
    status: 303,
    headers: { Location: exists ? path : `/${locale ?? ""}` },
  });
}
