import { getLatest } from "@/lib/data";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { xmlEscape } from "@/lib/xml";

export const revalidate = 300;

export async function GET() {
  const items = await getLatest(40);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>${xmlEscape(SITE_NAME)}</title>
  <link>${SITE_URL}</link>
  <description>लखनऊ, उत्तर प्रदेश से ताज़ा खबरें</description>
  <language>hi-IN</language>
  <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (a) => `  <item>
    <title>${xmlEscape(a.title)}</title>
    <link>${SITE_URL}/news/${xmlEscape(a.slug)}</link>
    <guid isPermaLink="true">${SITE_URL}/news/${xmlEscape(a.slug)}</guid>
    <pubDate>${a.published_at ? new Date(a.published_at).toUTCString() : ""}</pubDate>
    <description>${xmlEscape(a.summary)}</description>${a.cover_url ? `\n    <media:content url="${xmlEscape(a.cover_url)}" medium="image"/>` : ""}
  </item>`,
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
