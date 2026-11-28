import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import type { Article, Section } from "@/lib/types";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export const metadata: Metadata = { title: "Edit story (खबर एडिट करें)" };

export default async function EditArticlePage(props: PageProps<"/admin/articles/[id]">) {
  const { id } = await props.params;
  const articleId = Number(id);
  if (!Number.isInteger(articleId) || articleId <= 0) notFound();

  const { supabase, staff } = await requireStaff();
  const [{ data: article }, { data: sections }] = await Promise.all([
    supabase.from("articles").select("*").eq("id", articleId).maybeSingle(),
    supabase.from("sections").select("id,name,parent_id,is_active").order("sort_order").order("name"),
  ]);
  if (!article) notFound();

  return (
    <ArticleEditor
      article={article as Article}
      sections={(sections as Pick<Section, "id" | "name" | "parent_id" | "is_active">[]) ?? []}
      defaultAuthor={staff.name}
      canDelete={staff.role === "admin"}
    />
  );
}
