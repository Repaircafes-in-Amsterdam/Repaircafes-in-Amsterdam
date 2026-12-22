/** @type {import('next').NextConfig} */
import createNextIntlPlugin from "next-intl/plugin";
import createMDX from "@next/mdx";
const withNextIntl = createNextIntlPlugin();

const withMDX = createMDX({});

const nextConfig = {
  // The browser tests and the Lighthouse script build into their own folder
  // (see playwright.config.ts and scripts/lighthouse.mjs).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  images: {
    // AVIF first (smallest), WebP as fallback; browsers without either get the original
    formats: ["image/avif", "image/webp"],
  },
  // Pages are served as a static shell from the CDN, only the parts that depend on
  // the current time or the search params are rendered on each request.
  cacheComponents: true,
  // Keep prefetching per link. It also makes unknown cafes and festivals wait for
  // the page itself, so they get a 404 status instead of a shell with status 200.
  partialPrefetching: false,
  experimental: {
    staleTimes: {
      dynamic: 30, // default from before v15.0.0
    },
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

export default withMDX(withNextIntl(nextConfig));
