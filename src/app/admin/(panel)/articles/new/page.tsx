import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import type { Section } from "@/lib/types";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export const metadata: Metadata = { title: "New story (नई खबर)" };

export default async function NewArticlePage() {
  const { supabase, staff } = await requireStaff();
  const { data } = await supabase.from("sections").select("id,name,parent_id,is_active").order("sort_order").order("name");
  return <ArticleEditor sections={(data as SectionOption[]) ?? []} article={null} defaultAuthor={staff.name} />;
}

type SectionOption = Pick<Section, "id" | "name" | "parent_id" | "is_active">;
