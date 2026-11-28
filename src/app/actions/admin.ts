"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { getAuth } from "@/lib/auth";
import { sanitizeArticleHtml, plainText } from "@/lib/sanitize";
import { articleSlug, slugify } from "@/lib/slug";
import { parseYouTubeId } from "@/lib/youtube";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { MEDIA_BUCKET, SUPABASE_URL } from "@/lib/env";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

const fail = (error: string): ActionResult<never> => ({ ok: false, error });

/** Every mutating action re-checks the session; RLS is the final guard. */
async function staffCtx(adminOnly = false) {
  const auth = await getAuth();
  if (!auth?.staff) throw new Error("Please log in. (लॉगिन ज़रूरी है)");
  if (adminOnly && auth.staff.role !== "admin") throw new Error("Only admins can do this. (केवल एडमिन)");
  return { supabase: auth.supabase, staff: auth.staff };
}

function refreshSite() {
  revalidatePath("/", "layout");
}

function pgMessage(err: { code?: string; message: string }) {
  if (err.code === "23505") return "This slug is already in use. Choose another one.";
  if (err.code === "42501") return "You don't have permission to do this. (अनुमति नहीं है)";
  if (err.code === "23503") return "The linked record does not exist.";
  return err.message;
}

async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Something went wrong. (कुछ गड़बड़ हुई)");
  }
}

/* ------------------------------------------------------------------ auth */

export async function signIn(_: unknown, fd: FormData): Promise<{ error: string } | null> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "/admin");
  if (!email || !password) return { error: "Enter email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Wrong email or password. (ईमेल या पासवर्ड गलत है)" };

  const { data: staff } = await supabase.from("staff").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!staff) {
    await supabase.auth.signOut();
    return { error: "This account has no access to the admin panel." };
  }
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function changePassword(_: unknown, fd: FormData): Promise<{ ok: boolean; message: string } | null> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return { ok: false, message: "Password must be at least 10 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, message: error.message } : { ok: true, message: "Password changed. (पासवर्ड बदल गया)" };
}

/* -------------------------------------------------------------- articles */

const galleryItem = z.object({ url: z.url(), caption: z.string().max(200).optional() });

const articleInput = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(3, "Headline must be at least 3 characters").max(300),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(600).default(""),
  content: z.string().max(400_000).default(""),
  cover_url: z.url().nullable().default(null),
  cover_alt: z.string().trim().max(200).default(""),
  cover_caption: z.string().trim().max(300).default(""),
  video_url: z.url().nullable().default(null),
  youtube: z.string().trim().max(200).default(""),
  gallery: z.array(galleryItem).max(40).default([]),
  section_id: z.number().int().positive().nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  location: z.string().trim().max(80).default(""),
  author_name: z.string().trim().max(80).default(""),
  status: z.enum(["draft", "published"]),
  is_breaking: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  published_at: z.iso.datetime({ offset: true }).nullable().default(null),
});
export type ArticleInput = z.input<typeof articleInput>;

export async function saveArticle(input: ArticleInput): Promise<ActionResult<{ id: number; slug: string }>> {
  return guard<{ id: number; slug: string }>(async () => {
    const { supabase, staff } = await staffCtx();
    const parsed = articleInput.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details");
    const d = parsed.data;

    const youtube_id = d.youtube ? parseYouTubeId(d.youtube) : null;
    if (d.youtube && !youtube_id) return fail("Invalid YouTube link.");

    const customSlug = d.slug ? slugify(d.slug, 110) : "";
    const row = {
      title: plainText(d.title, 300),
      summary: plainText(d.summary, 600),
      content: sanitizeArticleHtml(d.content),
      cover_url: d.cover_url,
      cover_alt: plainText(d.cover_alt, 200),
      cover_caption: plainText(d.cover_caption, 300),
      video_url: d.video_url,
      youtube_id,
      gallery: d.gallery.map((g) => ({ url: g.url, caption: g.caption ? plainText(g.caption, 200) : "" })),
      section_id: d.section_id,
      tags: [...new Set(d.tags.map((t) => plainText(t, 40).replace(/^#/, "")).filter(Boolean))],
      location: plainText(d.location, 80),
      author_name: plainText(d.author_name || staff.name, 80),
      status: d.status,
      is_breaking: d.is_breaking,
      is_featured: d.is_featured,
      published_at: d.status === "published" ? d.published_at ?? new Date().toISOString() : d.published_at,
    };

    if (d.id) {
      const update = customSlug ? { ...row, slug: customSlug } : row;
      const { data, error } = await supabase.from("articles").update(update).eq("id", d.id).select("id, slug").single();
      if (error) return fail(pgMessage(error));
      refreshSite();
      return { ok: true, data: data as { id: number; slug: string }, message: "Story saved. (खबर सेव हुई)" };
    }

    const { data, error } = await supabase
      .from("articles")
      .insert({ ...row, slug: customSlug || articleSlug(d.title), author_id: staff.userId })
      .select("id, slug")
      .single();
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true, data: data as { id: number; slug: string }, message: "Story created. (खबर बन गई)" };
  });
}

export async function setArticleStatus(id: number, status: "draft" | "published"): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const patch: Record<string, unknown> = { status };
    if (status === "published") {
      const { data } = await supabase.from("articles").select("published_at").eq("id", id).single();
      if (!(data as { published_at: string | null } | null)?.published_at) patch.published_at = new Date().toISOString();
    }
    const { error } = await supabase.from("articles").update(patch).eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    revalidatePath("/admin/articles");
    return { ok: true };
  });
}

export async function toggleArticleFlag(id: number, flag: "is_breaking" | "is_featured", value: boolean): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("articles").update({ [flag]: value }).eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    revalidatePath("/admin/articles");
    return { ok: true };
  });
}

/** Every media-library URL a story uses: cover, video, gallery and images/videos inside the body. */
function mediaUrlsOf(a: { cover_url: string | null; video_url: string | null; gallery: { url: string }[]; content: string }) {
  const prefix = `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const urls = new Set<string>();
  for (const u of [a.cover_url, a.video_url, ...(a.gallery ?? []).map((g) => g.url)]) if (u?.startsWith(prefix)) urls.add(u);
  for (const m of a.content.matchAll(/\bsrc="([^"]+)"/g)) if (m[1].startsWith(prefix)) urls.add(m[1]);
  return [...urls];
}

/** True if any other story or any ad still uses this file. */
async function mediaStillUsed(supabase: Awaited<ReturnType<typeof createClient>>, url: string, exceptId: number) {
  const head = { count: "exact" as const, head: true };
  const checks = await Promise.all([
    supabase.from("articles").select("id", head).neq("id", exceptId).or(`cover_url.eq.${url},video_url.eq.${url}`),
    // jsonb containment must be sent as JSON; .contains() would encode a Postgres array and 400.
    supabase.from("articles").select("id", head).neq("id", exceptId).filter("gallery", "cs", JSON.stringify([{ url }])),
    supabase.from("articles").select("id", head).neq("id", exceptId).like("content", `%${url}%`),
    supabase.from("ads").select("id", head).eq("image_url", url),
  ]);
  // On any query error, keep the file: a leftover file is harmless, a broken image is not.
  return checks.some((c) => c.error || (c.count ?? 0) > 0);
}

export async function deleteArticle(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx(true);
    const { data: article } = await supabase.from("articles").select("cover_url,video_url,gallery,content").eq("id", id).maybeSingle();
    if (!article) return fail("Story not found or no permission.");

    const { error, count } = await supabase.from("articles").delete({ count: "exact" }).eq("id", id);
    if (error) return fail(pgMessage(error));
    if (!count) return fail("Story not found or no permission.");

    // Remove the story's own files from Storage + the media library.
    const prefix = `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/`;
    const orphans: string[] = [];
    for (const url of mediaUrlsOf(article as Parameters<typeof mediaUrlsOf>[0])) {
      if (!(await mediaStillUsed(supabase, url, id))) orphans.push(url);
    }
    let removed = 0;
    if (orphans.length) {
      const paths = orphans.map((u) => decodeURIComponent(u.slice(prefix.length)));
      const { data: gone } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);
      await supabase.from("media").delete().in("path", paths);
      removed = gone?.length ?? 0;
      revalidatePath("/admin/media");
    }

    refreshSite();
    revalidatePath("/admin/articles");
    return { ok: true, message: removed ? `Story and ${removed} media file(s) deleted (खबर और मीडिया मिटा दिए)` : undefined };
  });
}

/* -------------------------------------------------------------- sections */

const sectionInput = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1, "Enter a name").max(80),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).default(""),
  parent_id: z.number().int().positive().nullable().default(null),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be in #RRGGBB format").default("#b4141e"),
  sort_order: z.number().int().min(0).max(9999).default(0),
  show_in_nav: z.boolean().default(true),
  show_on_home: z.boolean().default(true),
  is_active: z.boolean().default(true),
});
export type SectionInput = z.input<typeof sectionInput>;

export async function saveSection(input: SectionInput): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx(true);
    const parsed = sectionInput.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details");
    const d = parsed.data;
    const slug = slugify(d.slug || d.name, 60);
    if (!slug) return fail("Write the slug in English letters (e.g. sports).");

    if (d.parent_id) {
      if (d.parent_id === d.id) return fail("A section cannot be its own parent.");
      const { data: parent } = await supabase.from("sections").select("parent_id").eq("id", d.parent_id).single();
      if ((parent as { parent_id: number | null } | null)?.parent_id) return fail("Only one level of sub-types is allowed.");
      if (d.id) {
        const { count } = await supabase.from("sections").select("id", { count: "exact", head: true }).eq("parent_id", d.id);
        if (count) return fail("This section has its own sub-types, so it cannot be placed inside another section.");
      }
    }

    const row = { ...d, slug };
    delete (row as { id?: number }).id;
    const { error } = d.id
      ? await supabase.from("sections").update(row).eq("id", d.id)
      : await supabase.from("sections").insert(row);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true, message: "Section saved. (सेक्शन सेव हुआ)" };
  });
}

export async function deleteSection(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx(true);
    const { error } = await supabase.from("sections").delete().eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true };
  });
}

/* -------------------------------------------------------------- comments */

export async function moderateComment(id: number, status: "approved" | "spam" | "pending"): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("comments").update({ status }).eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true };
  });
}

export async function deleteComment(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true };
  });
}

/* -------------------------------------------------------------- messages */

export async function setMessageRead(id: number, is_read: boolean): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("messages").update({ is_read }).eq("id", id);
    if (error) return fail(pgMessage(error));
    revalidatePath("/admin", "layout");
    return { ok: true };
  });
}

export async function deleteMessage(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) return fail(pgMessage(error));
    revalidatePath("/admin", "layout");
    return { ok: true };
  });
}

/* ------------------------------------------------------------------- ads */

const adInput = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(1, "Enter a name").max(120),
  image_url: z.url("Choose an ad image"),
  link_url: z.union([z.literal(""), z.url("Invalid link")]).default(""),
  placement: z.enum(["header", "home_middle", "sidebar", "article"]),
  is_active: z.boolean().default(true),
  starts_at: z.iso.datetime({ offset: true }).nullable().default(null),
  ends_at: z.iso.datetime({ offset: true }).nullable().default(null),
  sort_order: z.number().int().min(0).max(9999).default(0),
});
export type AdInput = z.input<typeof adInput>;

export async function saveAd(input: AdInput): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const parsed = adInput.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details");
    const { id, ...row } = parsed.data;
    const { error } = id
      ? await supabase.from("ads").update(row).eq("id", id)
      : await supabase.from("ads").insert(row);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true, message: "Ad saved. (विज्ञापन सेव हुआ)" };
  });
}

export async function deleteAd(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { error } = await supabase.from("ads").delete().eq("id", id);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true };
  });
}

/* ----------------------------------------------------------------- media */

export async function deleteMedia(id: number): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx();
    const { data, error } = await supabase.from("media").select("path").eq("id", id).single();
    if (error || !data) return fail("File not found.");
    const path = (data as { path: string }).path;
    const { error: sErr } = await supabase.storage.from("media").remove([path]);
    if (sErr) return fail(sErr.message);
    await supabase.from("media").delete().eq("id", id);
    revalidatePath("/admin/media");
    return { ok: true };
  });
}

/* -------------------------------------------------------------- settings */

const settingsInput = z.object({
  phone: z.string().trim().max(20),
  whatsapp: z.string().trim().regex(/^\d{10,15}$/, "WhatsApp number must be digits only with country code (e.g. 917007549250)"),
  email: z.email("Invalid email"),
  address: z.string().trim().max(200),
  tagline: z.string().trim().max(120),
  tickerFallback: z.array(z.string().trim().max(200)).max(10),
  facebook: z.union([z.literal(""), z.url()]),
  youtube: z.union([z.literal(""), z.url()]),
  instagram: z.union([z.literal(""), z.url()]),
  x: z.union([z.literal(""), z.url()]),
  editorName: z.string().trim().max(120),
  grievanceOfficer: z.string().trim().max(120),
  grievanceEmail: z.union([z.literal(""), z.email()]),
  registration: z.string().trim().max(200),
});
export type SettingsInput = z.input<typeof settingsInput>;

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await staffCtx(true);
    const parsed = settingsInput.safeParse({ ...DEFAULT_SETTINGS, ...input });
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details");
    const { error } = await supabase
      .from("site_settings")
      .update({ data: parsed.data, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) return fail(pgMessage(error));
    refreshSite();
    return { ok: true, message: "Settings saved. (सेटिंग्स सेव हुईं)" };
  });
}

/* ------------------------------------------------------------------ team */

const staffInput = z.object({
  email: z.email("Invalid email"),
  full_name: z.string().trim().min(2, "Enter a name").max(80),
  role: z.enum(["admin", "editor"]),
  password: z.string().min(10, "Password must be at least 10 characters").max(72),
});
export type StaffInput = z.input<typeof staffInput>;

export async function createStaff(input: StaffInput): Promise<ActionResult> {
  return guard(async () => {
    await staffCtx(true);
    const parsed = staffInput.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details");
    const svc = adminClient();
    if (!svc) return fail("SUPABASE_SECRET_KEY is not set.");
    const d = parsed.data;

    const { data: created, error } = await svc.auth.admin.createUser({
      email: d.email,
      password: d.password,
      email_confirm: true,
      user_metadata: { full_name: d.full_name },
    });
    if (error || !created.user) return fail(error?.message ?? "Could not create the user.");

    const { error: sErr } = await svc.from("staff").insert({ user_id: created.user.id, full_name: d.full_name, role: d.role });
    if (sErr) {
      await svc.auth.admin.deleteUser(created.user.id);
      return fail(pgMessage(sErr));
    }
    revalidatePath("/admin/team");
    return { ok: true, message: "Team member added. (मेंबर जुड़ गया)" };
  });
}

export async function updateStaffRole(userId: string, role: "admin" | "editor"): Promise<ActionResult> {
  return guard(async () => {
    const { supabase, staff } = await staffCtx(true);
    if (userId === staff.userId) return fail("You cannot change your own role.");
    const { error } = await supabase.from("staff").update({ role }).eq("user_id", userId);
    if (error) return fail(pgMessage(error));
    revalidatePath("/admin/team");
    return { ok: true };
  });
}

export async function removeStaff(userId: string): Promise<ActionResult> {
  return guard(async () => {
    const { staff } = await staffCtx(true);
    if (userId === staff.userId) return fail("You cannot remove yourself.");
    const svc = adminClient();
    if (!svc) return fail("SUPABASE_SECRET_KEY is not set.");
    // Deleting the auth user cascades the staff row. Any still-valid access
    // token loses all write access immediately, because RLS checks `staff`.
    const { error } = await svc.auth.admin.deleteUser(userId);
    if (error) return fail(error.message);
    revalidatePath("/admin/team");
    return { ok: true };
  });
}
