import { getLatest, getSections, getSettings } from "@/lib/data";
import { SITE_NAME, SITE_NAME_EN, SITE_URL } from "@/lib/env";

export const revalidate = 600;

/**
 * /llms.txt — a plain-text map of the site for AI assistants (ChatGPT, Claude,
 * Perplexity, Gemini…), following the llms.txt convention (https://llmstxt.org).
 */
export async function GET() {
  const [sections, latest, settings] = await Promise.all([getSections(), getLatest(30), getSettings()]);
  const top = sections.filter((s) => !s.parent_id);

  const lines = [
    `# ${SITE_NAME} (${SITE_NAME_EN})`,
    "",
    `> ${SITE_NAME} is a Hindi-language news website covering national, state (Uttar Pradesh) and local news: politics, crime, accidents, festivals, entertainment, knowledge and international affairs. ${settings.tagline}`,
    "",
    `- Language: Hindi (hi-IN)`,
    `- Website: ${SITE_URL}`,
    `- Contact: ${settings.email}${settings.phone ? `, +91 ${settings.phone}` : ""}`,
    `- RSS feed: ${SITE_URL}/feed.xml`,
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Google News sitemap: ${SITE_URL}/news-sitemap.xml`,
    "",
    "## Sections",
    "",
    ...top.map((s) => `- [${s.name}](${SITE_URL}/section/${s.slug})${s.description ? `: ${s.description}` : ""}`),
    "",
    "## Latest stories",
    "",
    ...latest.map((a) => `- [${a.title}](${SITE_URL}/news/${a.slug})${a.summary ? `: ${a.summary}` : ""}`),
    "",
    "## About",
    "",
    `- [About us](${SITE_URL}/about)`,
    `- [Editorial policy](${SITE_URL}/editorial-policy)`,
    `- [Grievance redressal](${SITE_URL}/grievance)`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=600" },
  });
}
