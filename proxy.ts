import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlProxy = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // The CMS has its own languages. Without a database there is no CMS, then
  // this is an unknown page of the website like any other.
  const isAdmin = /^\/admin(\/|$)/.test(request.nextUrl.pathname);
  if (isAdmin && process.env.DATABASE_URL) return NextResponse.next();

  return intlProxy(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
  //   // Match only internationalized pathnames
  //   matcher: ["/", "/(de|en)/:path*"],
};
