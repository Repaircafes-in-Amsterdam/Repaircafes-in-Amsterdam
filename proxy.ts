import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { PATH_HEADER } from "./app/constants";
import { routing } from "./i18n/routing";

const intlProxy = createMiddleware(routing);
// Previews are in the language of their address. Otherwise it's the last one that was used, which can be
// the one of another preview.
const previewProxy = createMiddleware({ ...routing, localeDetection: false });

// Of Next.js. Its draftMode() is always off here in a production build. Whether the value is right is
// checked by the pages.
const DRAFT_MODE_COOKIE = "__prerender_bypass";

export default function proxy(request: NextRequest) {
  // The CMS has its own languages. Without a database there is no CMS, then
  // this is an unknown page of the website like any other.
  const isAdmin = /^\/admin(\/|$)/.test(request.nextUrl.pathname);
  if (isAdmin && process.env.DATABASE_URL) return NextResponse.next();

  if (!request.cookies.has(DRAFT_MODE_COOKIE)) return intlProxy(request);

  // Layouts don't know which page is open, but a preview needs it. See app/data/preview.ts.
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname);
  return previewProxy(new NextRequest(request, { headers }));
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
  //   // Match only internationalized pathnames
  //   matcher: ["/", "/(de|en)/:path*"],
};
