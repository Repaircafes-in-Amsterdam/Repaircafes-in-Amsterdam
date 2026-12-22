import type { MetadataRoute } from "next";
import { BASE_URL } from "./constants";

// Pages only meant for coordinators and other insiders.
const INTERNAL = ["/events", "/en/events"];

// Crawlers that feed AI models and AI answers are kept out of the internal
// pages. Search engines may still crawl them: they need to, to see the pages'
// noindex. A page blocked here can still get listed when linked elsewhere.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
  "meta-externalagent",
  "Bytespider",
  "Amazonbot",
  "cohere-ai",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: "/private/",
      },
      {
        userAgent: AI_CRAWLERS,
        allow: "/",
        disallow: ["/private/", ...INTERNAL],
      },
    ],
    sitemap: BASE_URL + "sitemap.xml",
  };
}
