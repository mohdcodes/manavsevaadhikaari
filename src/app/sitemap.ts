import type { MetadataRoute } from "next";
import { getSections, getSitemapArticles } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [sections, articles] = await Promise.all([getSections(), getSitemapArticles()]);
  const statics = ["", "/latest", "/videos", "/about", "/contact", "/advertise", "/editorial-policy", "/grievance", "/privacy", "/terms"];
  return [
    ...statics.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === "" || p === "/latest" ? ("hourly" as const) : ("monthly" as const) })),
    ...sections.map((s) => ({ url: `${SITE_URL}/section/${s.slug}`, changeFrequency: "hourly" as const })),
    ...articles.map((a) => ({ url: `${SITE_URL}/news/${a.slug}`, lastModified: a.updated_at })),
  ];
}
