import { getSitemapArticles } from "@/lib/data";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { xmlEscape } from "@/lib/xml";

export const revalidate = 300;

/** Google News sitemap: only stories from the last 48 hours, max 1000. */
export async function GET() {
  const cutoff = Date.now() - 48 * 3600_000;
  const items = (await getSitemapArticles(1000)).filter(
    (a) => a.published_at && new Date(a.published_at).getTime() >= cutoff,
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items
  .map(
    (a) => `  <url>
    <loc>${SITE_URL}/news/${xmlEscape(a.slug)}</loc>
    <news:news>
      <news:publication><news:name>${xmlEscape(SITE_NAME)}</news:name><news:language>hi</news:language></news:publication>
      <news:publication_date>${a.published_at}</news:publication_date>
      <news:title>${xmlEscape(a.title)}</news:title>
    </news:news>
  </url>`,
  )
  .join("\n")}
</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
