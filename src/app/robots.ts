import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

const PRIVATE = ["/admin", "/api", "/search"];

// Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot…)
// are welcomed explicitly so they can cite the site's stories.
const AI_AND_SEARCH_BOTS = [
  "Googlebot", "Googlebot-News", "Googlebot-Image", "Google-Extended", "Bingbot",
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User",
  "Applebot", "Applebot-Extended", "DuckDuckBot", "YandexBot", "CCBot", "Meta-ExternalAgent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_AND_SEARCH_BOTS, allow: "/", disallow: PRIVATE },
      { userAgent: "*", allow: "/", disallow: PRIVATE },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
    host: SITE_URL,
  };
}
