import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";

export async function POST(_req: Request, ctx: RouteContext<"/api/views/[id]">) {
  const { id } = await ctx.params;
  const articleId = Number(id);
  if (!Number.isInteger(articleId) || articleId <= 0) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const db = adminClient();
  if (db) {
    const { error } = await db.rpc("increment_article_views", { p_id: articleId });
    if (error) console.error("[views]", error);
  }
  return new NextResponse(null, { status: 204 });
}
