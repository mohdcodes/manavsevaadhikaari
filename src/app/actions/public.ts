"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { plainText } from "@/lib/sanitize";

export type FormState = { ok: boolean; message: string } | null;

const UNKNOWN_IP = "unknown-ip";

async function ipHash() {
  const h = await headers();
  // Read the client IP from exactly ONE header that the host's edge sets and
  // overwrites — no fallback chain, so a client can't choose a spoofable one.
  //   Render (Cloudflare edge): true-client-ip   (default)
  //   Vercel:                   x-real-ip
  //   Proxy appending to XFF:   x-forwarded-for  (right-most, proxy-added entry)
  const name = (process.env.TRUSTED_IP_HEADER || "true-client-ip").toLowerCase();
  const raw = h.get(name);
  const ip = (name === "x-forwarded-for" ? raw?.split(",").pop() : raw)?.trim();
  // Unknown IP: everyone without one shares a single, stricter bucket (fails closed
  // for that traffic only, so readers with a known IP are never locked out).
  if (!ip) {
    // Should never happen behind a correctly configured host: surface it in the logs.
    console.error(`[rate-limit] trusted IP header "${name}" missing; check TRUSTED_IP_HEADER for this host`);
    return UNKNOWN_IP;
  }
  const salt = process.env.SUPABASE_SECRET_KEY?.slice(-16) ?? "msa";
  return createHash("sha256").update(ip + salt).digest("hex").slice(0, 32);
}

/** Bots fill hidden fields and submit instantly; humans do neither. */
function looksLikeBot(fd: FormData) {
  if (String(fd.get("website") ?? "").length > 0) return true;
  const started = Number(fd.get("ts") ?? 0);
  return !started || Date.now() - started < 2500;
}

async function tooMany(table: "comments" | "messages", hash: string, max: number) {
  if (hash === UNKNOWN_IP) max *= 4; // shared bucket: a little more room, still capped
  const db = adminClient();
  if (!db) return false;
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", hash)
    .gte("created_at", since);
  return (count ?? 0) >= max;
}


const commentSchema = z.object({
  articleId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "नाम कम से कम 2 अक्षर का हो").max(60),
  body: z.string().trim().min(2, "कमेंट लिखें").max(1000, "कमेंट 1000 अक्षरों से छोटा रखें"),
});

export async function submitComment(_: FormState, fd: FormData): Promise<FormState> {
  if (looksLikeBot(fd)) return { ok: true, message: "धन्यवाद! आपका कमेंट समीक्षा के बाद दिखेगा।" };
  const parsed = commentSchema.safeParse({
    articleId: fd.get("articleId"),
    name: fd.get("name"),
    body: fd.get("body"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "जानकारी जांचें" };

  const db = adminClient();
  if (!db) return { ok: false, message: "सर्वर कॉन्फ़िगर नहीं है।" };
  const hash = await ipHash();
  if (await tooMany("comments", hash, 5)) {
    return { ok: false, message: "बहुत ज़्यादा कमेंट। कृपया कुछ देर बाद कोशिश करें।" };
  }

  // Only live, published stories accept comments.
  const { data: article } = await db
    .from("articles")
    .select("id")
    .eq("id", parsed.data.articleId)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (!article) return { ok: false, message: "यह खबर उपलब्ध नहीं है।" };

  const { error } = await db.from("comments").insert({
    article_id: parsed.data.articleId,
    name: plainText(parsed.data.name, 60),
    body: plainText(parsed.data.body, 1000),
    ip_hash: hash,
  });
  if (error) {
    console.error("[comment]", error);
    return { ok: false, message: "कमेंट नहीं भेजा जा सका। दोबारा कोशिश करें।" };
  }
  return { ok: true, message: "धन्यवाद! आपका कमेंट समीक्षा के बाद दिखेगा।" };
}

const contactSchema = z.object({
  name: z.string().trim().min(2, "नाम लिखें").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "सही मोबाइल नंबर लिखें"),
  email: z.union([z.literal(""), z.email("सही ईमेल लिखें")]),
  subject: z.string().trim().max(80),
  body: z.string().trim().min(5, "संदेश लिखें").max(3000),
});

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  if (looksLikeBot(fd)) return { ok: true, message: "संदेश मिल गया। हम जल्द संपर्क करेंगे।" };
  const parsed = contactSchema.safeParse({
    name: fd.get("name"),
    phone: fd.get("phone"),
    email: fd.get("email") ?? "",
    subject: fd.get("subject") ?? "",
    body: fd.get("body"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "जानकारी जांचें" };

  const db = adminClient();
  if (!db) return { ok: false, message: "सर्वर कॉन्फ़िगर नहीं है।" };
  const hash = await ipHash();
  if (await tooMany("messages", hash, 4)) {
    return { ok: false, message: "बहुत ज़्यादा संदेश। कृपया कुछ देर बाद कोशिश करें या कॉल करें।" };
  }

  const d = parsed.data;
  const { error } = await db.from("messages").insert({
    name: plainText(d.name, 80),
    phone: d.phone,
    email: d.email,
    subject: plainText(d.subject, 80),
    body: plainText(d.body, 3000),
    ip_hash: hash,
  });
  if (error) {
    console.error("[contact]", error);
    return { ok: false, message: "संदेश नहीं जा सका। कृपया कॉल या WhatsApp करें।" };
  }
  return { ok: true, message: "संदेश मिल गया। हम जल्द संपर्क करेंगे।" };
}
