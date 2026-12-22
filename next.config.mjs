/** @type {import('next').NextConfig} */
import withBundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";
import createMDX from "@next/mdx";
const withNextIntl = createNextIntlPlugin();

const analyzeBundle = !!process.env.npm_config_analyzebundle;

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
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      // Only when using .svg?react
      // Requires *.svg?react declaration, see global.d.ts
      resourceQuery: /react/,
      use: [{ loader: "@svgr/webpack", options: { titleProp: true } }],
    });

    return config;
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

export default withMDX(
  withNextIntl(analyzeBundle ? withBundleAnalyzer()(nextConfig) : nextConfig),
);
