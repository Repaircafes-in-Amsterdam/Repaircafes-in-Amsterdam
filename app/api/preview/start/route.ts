import { draftMode } from "next/headers";
import { getSafeRedirect } from "payload/shared";
import { getCms, hasDatabase } from "@/app/data/database";

/**
 * Starts previewing, on the page of `path`. Which drafts someone can see depends on their account, see
 * app/data/preview.ts.
 */
export async function GET(request: Request) {
  if (!hasDatabase()) return new Response(null, { status: 404 });

  const cms = await getCms();
  const { user } = await cms.auth({ headers: request.headers });
  if (!user)
    return new Response(
      "Log eerst in op /admin om een voorbeeld te bekijken. / Log in at /admin first to see a preview.",
      { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );

  (await draftMode()).enable();
  // Only to pages of this website
  const path = getSafeRedirect({
    redirectTo: new URL(request.url).searchParams.get("path") ?? "/",
    fallbackTo: "/",
  });
  return new Response(null, { status: 307, headers: { Location: path } });
}
