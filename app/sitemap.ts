import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import data from "@/data/data/cafes.json";
import { BASE_URL } from "./constants";
import { routing } from "@/i18n/routing";

const cafes: MetadataRoute.Sitemap = data.map((rc) => ({
  url: `cafe/${rc.slug}`,
  lastModified: new Date(),
  changeFrequency: "monthly",
  priority: 0.9,
}));

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Uses the current time, so without this it would be generated on each request.
  "use cache";
  cacheLife("max");

  return (
    [
      {
        url: "",
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1,
      },
      ...cafes,
      {
        url: "repaircafes",
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.7,
      },
      {
        url: "about",
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.7,
      },
      {
        url: "join-as-boardmember",
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.3,
      },
      {
        url: "cheatsheet",
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.5,
      },
      {
        url: "map",
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.5,
      },
    ] as MetadataRoute.Sitemap
  ).map((entry) => ({
    ...entry,
    // Add base url to all urls
    url: BASE_URL + entry.url,
    // Add language alternates
    alternates: {
      languages: {
        ...Object.fromEntries(
          routing.locales.map((locale) => {
            const segments = [
              locale === routing.defaultLocale ? null : locale,
              entry.url,
            ].filter(Boolean);
            return [
              locale,
              segments.length ? `${BASE_URL}${segments.join("/")}` : BASE_URL,
            ];
          }),
        ),
        "x-default": `${BASE_URL}${entry.url}`,
      },
    },
  }));
}
