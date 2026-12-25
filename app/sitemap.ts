import type { MetadataRoute } from "next";
import { getCafes } from "@/app/data/cafes";
import { getFestivals } from "@/app/data/festivals";
import { BASE_URL } from "./constants";
import { routing } from "@/i18n/routing";

// Cafés can start or stop on a date, so make the sitemap again every hour
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cafes = await getCafes(routing.defaultLocale);
  const festivals = await getFestivals(routing.defaultLocale);
  return (
    [
      {
        url: "",
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1,
      },
      ...cafes.map((rc) => ({
        url: `cafe/${rc.slug}`,
        lastModified: new Date(rc.updatedAt),
        changeFrequency: "monthly",
        priority: 0.9,
      })),
      ...festivals.map((festival) => ({
        url: `festival/${festival.slug}`,
        lastModified: new Date(festival.updatedAt),
        changeFrequency: "monthly",
        priority: 0.8,
      })),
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
