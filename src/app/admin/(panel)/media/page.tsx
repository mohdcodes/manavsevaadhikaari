import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { AdminPager } from "@/components/admin/AdminPager";
import { MediaLibrary, type MediaRow } from "@/components/admin/MediaLibrary";

export const metadata: Metadata = { title: "Media (मीडिया)" };
const PER_PAGE = 48;

export default async function MediaPage(props: PageProps<"/admin/media">) {
  const sp = await props.searchParams;
  const kind = sp.kind === "image" || sp.kind === "video" ? sp.kind : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { supabase } = await requireStaff();

  let q = supabase
    .from("media")
    .select("id,url,path,kind,mime,size_bytes,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (kind) q = q.eq("kind", kind);
  const { data, count } = await q;

  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);

  return (
    <>
      <PageHeader title="Media library (मीडिया लाइब्रेरी)" description={`${count ?? 0} files · photos and videos used in stories and ads`} />
      <MediaLibrary rows={(data as MediaRow[]) ?? []} kind={kind} />
      <AdminPager page={page} total={count ?? 0} perPage={PER_PAGE} base="/admin/media" params={params} />
    </>
  );
}
