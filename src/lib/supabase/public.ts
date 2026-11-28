import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";

/**
 * Cookie-less anonymous client for public pages. Because it never touches
 * request cookies, pages using it can be statically cached (ISR).
 * RLS guarantees it only ever sees published content.
 */
let client: ReturnType<typeof createClient> | null = null;

export function publicClient() {
  if (!isSupabaseConfigured) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
