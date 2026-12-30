/** @type {import('next').NextConfig} */
import createNextIntlPlugin from "next-intl/plugin";
import createMDX from "@next/mdx";
import { withPayload } from "@payloadcms/next/withPayload";
const withNextIntl = createNextIntlPlugin();

const withMDX = createMDX({});

// Without a database the website shows made-up data, which visitors should never see.
if (process.env.VERCEL_ENV === "production" && !process.env.DATABASE_URL)
  throw new Error("The live website needs a database, set DATABASE_URL");

const nextConfig = {
  // The browser tests and the Lighthouse script build into their own folder
  // (see playwright.config.ts and scripts/lighthouse.mjs).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Next.js otherwise refuses other devices in development, see `npm run demo -- --host`
  allowedDevOrigins: process.env.DEMO_ADDRESSES
    ? process.env.DEMO_ADDRESSES.split(",")
    : [],
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  images: {
    // AVIF first (smallest), WebP as fallback; browsers without either get the original
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      // Only when using .svg?react, other .svg imports stay URLs.
      // Requires *.svg?react declaration, see globals.d.ts
      "*.svg": {
        condition: { query: /react/ },
        loaders: [{ loader: "@svgr/webpack", options: { titleProp: true } }],
        as: "*.js",
      },
    },
  },
  async headers() {
    // The events pages are only for coordinators and other insiders: keep
    // them out of search engines and AI answers (see also app/robots.ts).
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return ["/events", "/events/:path*", "/en/events", "/en/events/:path*"].map(
      (source) => ({ source, headers: noindex, locale: false }),
    );
  },
  async redirects() {
    return [
      {
        source: "/cafe/:slug/events",
        destination: "/events/:slug",
        permanent: true,
        locale: false,
      },
    ];
  },
};

const config = withPayload(withMDX(withNextIntl(nextConfig)));

// Payload asks every page for the visitor's color scheme, for the theme of the
// admin. That makes Chrome request a visitor's first page twice, so only let
// the admin ask for it.
const allHeaders = config.headers;
config.headers = async () =>
  (await allHeaders()).map((rule) =>
    rule.source === "/:path*" &&
    rule.headers.some(({ key }) => key === "Critical-CH")
      ? { ...rule, source: "/admin/:path*" }
      : rule,
  );

export default config;
