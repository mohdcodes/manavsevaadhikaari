import "server-only";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import {
  DEFAULT_SETTINGS,
  type Ad,
  type Article,
  type ArticleCard,
  type Comment,
  type Section,
  type SiteSettings,
} from "@/lib/types";

export const CARD_COLUMNS =
  "id,title,slug,summary,cover_url,cover_alt,youtube_id,video_url,location,published_at,section_id,is_breaking";

function nowIso() {
  return new Date().toISOString();
}

function logError(where: string, error: unknown) {
  if (error) console.error(`[data:${where}]`, error);
}

/** Base query for live, published stories (RLS also enforces this). */
function published(columns = CARD_COLUMNS) {
  const db = publicClient();
  if (!db) return null;
  return db
    .from("articles")
    .select(columns)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("published_at", { ascending: false });
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const db = publicClient();
  if (!db) return DEFAULT_SETTINGS;
  const { data, error } = await db.from("site_settings").select("data").eq("id", 1).maybeSingle();
  logError("settings", error);
  const row = data as { data?: Partial<SiteSettings> } | null;
  return { ...DEFAULT_SETTINGS, ...(row?.data ?? {}) };
});

export const getSections = cache(async (): Promise<Section[]> => {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("sections")
    .select("*")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");
  logError("sections", error);
  return (data as Section[]) ?? [];
});

export async function getSectionBySlug(slug: string) {
  const all = await getSections();
  const section = all.find((s) => s.slug === slug) ?? null;
  if (!section) return null;
  const children = all.filter((s) => s.parent_id === section.id);
  const parent = section.parent_id ? all.find((s) => s.id === section.parent_id) ?? null : null;
  return { section, children, parent };
}

export async function getLatest(limit = 20, offset = 0): Promise<ArticleCard[]> {
  const q = published();
  if (!q) return [];
  const { data, error } = await q.range(offset, offset + limit - 1);
  logError("latest", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getLatestPage(page: number, perPage = 18) {
  const db = publicClient();
  if (!db) return { items: [] as ArticleCard[], total: 0 };
  const from = (page - 1) * perPage;
  const { data, error, count } = await db
    .from("articles")
    .select(CARD_COLUMNS, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  logError("latestPage", error);
  return { items: (data as unknown as ArticleCard[]) ?? [], total: count ?? 0 };
}

export async function getBySections(sectionIds: number[], page = 1, perPage = 18) {
  const db = publicClient();
  if (!db || sectionIds.length === 0) return { items: [] as ArticleCard[], total: 0 };
  const from = (page - 1) * perPage;
  const { data, error, count } = await db
    .from("articles")
    .select(CARD_COLUMNS, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", nowIso())
    .in("section_id", sectionIds)
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  logError("bySections", error);
  return { items: (data as unknown as ArticleCard[]) ?? [], total: count ?? 0 };
}

export async function getBreaking(limit = 8): Promise<ArticleCard[]> {
  const q = published();
  if (!q) return [];
  const since = new Date(Date.now() - 2 * 86400_000).toISOString();
  const { data, error } = await q.eq("is_breaking", true).gte("published_at", since).limit(limit);
  logError("breaking", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getFeatured(limit = 5): Promise<ArticleCard[]> {
  const q = published();
  if (!q) return [];
  const { data, error } = await q.eq("is_featured", true).limit(limit);
  logError("featured", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getMostRead(limit = 6, days = 7): Promise<ArticleCard[]> {
  const db = publicClient();
  if (!db) return [];
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const { data, error } = await db
    .from("articles")
    .select(CARD_COLUMNS)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .gte("published_at", since)
    .order("views", { ascending: false })
    .limit(limit);
  logError("mostRead", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getVideos(limit = 12, offset = 0): Promise<ArticleCard[]> {
  const q = published();
  if (!q) return [];
  const { data, error } = await q
    .or("youtube_id.not.is.null,video_url.not.is.null")
    .range(offset, offset + limit - 1);
  logError("videos", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export const getArticleBySlug = cache(async (slug: string): Promise<Article | null> => {
  const q = published("*");
  if (!q) return null;
  const { data, error } = await q.eq("slug", slug).maybeSingle();
  logError("article", error);
  return (data as unknown as Article) ?? null;
});

export async function getRelated(article: Article, limit = 6): Promise<ArticleCard[]> {
  const q = published();
  if (!q || !article.section_id) return [];
  const { data, error } = await q
    .eq("section_id", article.section_id)
    .neq("id", article.id)
    .limit(limit);
  logError("related", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getByTag(tag: string, page = 1, perPage = 18) {
  const db = publicClient();
  if (!db) return { items: [] as ArticleCard[], total: 0 };
  const from = (page - 1) * perPage;
  const { data, error, count } = await db
    .from("articles")
    .select(CARD_COLUMNS, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", nowIso())
    .contains("tags", [tag])
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  logError("byTag", error);
  return { items: (data as unknown as ArticleCard[]) ?? [], total: count ?? 0 };
}

export async function searchArticles(query: string, limit = 30): Promise<ArticleCard[]> {
  const q = published();
  if (!q || !query.trim()) return [];
  const { data, error } = await q
    .textSearch("fts", query.trim(), { type: "websearch", config: "simple" })
    .limit(limit);
  logError("search", error);
  return (data as unknown as ArticleCard[]) ?? [];
}

export async function getApprovedComments(articleId: number): Promise<Comment[]> {
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("comments")
    .select("id,article_id,name,body,status,created_at")
    .eq("article_id", articleId)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(100);
  logError("comments", error);
  return (data as Comment[]) ?? [];
}

export const getAds = cache(async (): Promise<Ad[]> => {
  const db = publicClient();
  if (!db) return [];
  const now = nowIso();
  const { data, error } = await db
    .from("ads")
    .select("*")
    .eq("is_active", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order("sort_order");
  logError("ads", error);
  return (data as Ad[]) ?? [];
});

export async function getAd(placement: Ad["placement"]) {
  const ads = await getAds();
  const pool = ads.filter((a) => a.placement === placement);
  return pool[0] ?? null;
}

export async function getSitemapArticles(limit = 5000) {
  const q = published("slug,updated_at,published_at,title");
  if (!q) return [];
  const { data, error } = await q.limit(limit);
  logError("sitemap", error);
  return (data as unknown as Pick<Article, "slug" | "updated_at" | "published_at" | "title">[]) ?? [];
}
