import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import type { Section } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { SectionsManager } from "@/components/admin/SectionsManager";

export const metadata: Metadata = { title: "Sections (सेक्शन)" };

export default async function SectionsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("sections").select("*").order("sort_order").order("name");
  const sections = (data as Section[]) ?? [];

  const counts = await Promise.all(
    sections.map((s) => supabase.from("articles").select("id", { count: "exact", head: true }).eq("section_id", s.id)),
  );
  const usage: Record<number, number> = {};
  sections.forEach((s, i) => (usage[s.id] = counts[i].count ?? 0));

  return (
    <>
      <PageHeader title="Sections & sub-types (सेक्शन और प्रकार)" description="The website's menu and home-page blocks. Each section can have sub-types (e.g. क्राइम → साइबर क्राइम)." />
      <SectionsManager sections={sections} usage={usage} />
    </>
  );
}
