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
