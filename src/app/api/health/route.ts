import { publicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/**
 * Uptime / keep-alive endpoint. Pinging it keeps the Render free instance awake
 * and runs a tiny database read, so Supabase's free project never counts as idle.
 */
export async function GET() {
  const started = Date.now();
  let db: "ok" | "error" | "not-configured" = "not-configured";
  const client = publicClient();
  if (client) {
    const { error } = await client.from("sections").select("id").limit(1);
    db = error ? "error" : "ok";
  }
  return Response.json(
    { status: db === "error" ? "degraded" : "ok", db, ms: Date.now() - started, time: new Date().toISOString() },
    { status: db === "error" ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
