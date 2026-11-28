import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, isFuture } from "@/lib/format";
import type { Section } from "@/lib/types";
import { Badge, PageHeader, inputCls } from "@/components/admin/ui";
import { ArticleRowActions } from "@/components/admin/ArticleRowActions";
import { AdminPager } from "@/components/admin/AdminPager";

export const metadata: Metadata = { title: "News (खबरें)" };
const PER_PAGE = 25;

type Row = {
  id: number;
  title: string;
  slug: string;
  status: "draft" | "published";
  is_breaking: boolean;
  is_featured: boolean;
  published_at: string | null;
  updated_at: string;
  views: number;
  section_id: number | null;
  author_name: string;
};

export default async function ArticlesPage(props: PageProps<"/admin/articles">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = sp.status === "draft" || sp.status === "published" ? sp.status : "";
  const section = Number(sp.section) || 0;
  const page = Math.max(1, Number(sp.page) || 1);

  const { supabase, staff } = await requireStaff();

  let query = supabase
    .from("articles")
    .select("id,title,slug,status,is_breaking,is_featured,published_at,updated_at,views,section_id,author_name", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (status) query = query.eq("status", status);
  if (section) query = query.eq("section_id", section);
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);

  const [{ data, count, error }, { data: secData }] = await Promise.all([
    query,
    supabase.from("sections").select("id,name,parent_id").order("sort_order"),
  ]);
  const rows = (data as Row[]) ?? [];
  const sections = (secData as Pick<Section, "id" | "name" | "parent_id">[]) ?? [];
  const sectionName = new Map(sections.map((s) => [s.id, s.name]));

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (section) params.set("section", String(section));

  return (
    <>
      <PageHeader
        title="News (खबरें)"
        description={`${count ?? 0} stories in total`}
        actions={<Link href="/admin/articles/new" className="inline-flex h-10 items-center rounded-md bg-[#b4141e] px-4 font-semibold text-white hover:bg-[#8a0f17]">+ New story (नई खबर)</Link>}
      />

      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_160px_200px_auto]">
        <input name="q" defaultValue={q} placeholder="Search by headline… (शीर्षक से खोजें)" className={inputCls} />
        <select name="status" defaultValue={status} className={inputCls}>
          <option value="">All statuses (सभी स्थिति)</option>
          <option value="published">Published (प्रकाशित)</option>
          <option value="draft">Draft (ड्राफ्ट)</option>
        </select>
        <select name="section" defaultValue={section || ""} className={inputCls}>
          <option value="">All sections (सभी सेक्शन)</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.parent_id ? `— ${s.name}` : s.name}</option>
          ))}
        </select>
        <button className="h-10 rounded-md border border-gray-300 bg-white px-4 font-semibold hover:border-gray-900">Filter (फ़िल्टर)</button>
      </form>

      {error && <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error.message}</p>}

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-gray-500">No stories found. (कोई खबर नहीं मिली)</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((r) => {
              const scheduled = r.status === "published" && isFuture(r.published_at);
              return (
                <li key={r.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/articles/${r.id}`} className="font-semibold leading-snug hover:text-[#b4141e]">{r.title}</Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                      {r.status === "draft" ? <Badge tone="amber">Draft (ड्राफ्ट)</Badge> : scheduled ? <Badge tone="blue">Scheduled (शेड्यूल)</Badge> : <Badge tone="green">Published (प्रकाशित)</Badge>}
                      {r.is_breaking && <Badge tone="red">Breaking (ब्रेकिंग)</Badge>}
                      {r.is_featured && <Badge tone="blue">Featured (मुख्य)</Badge>}
                      {r.section_id && <span>{sectionName.get(r.section_id)}</span>}
                      <span>· {formatDateTime(r.published_at ?? r.updated_at)}</span>
                      {r.author_name && <span>· {r.author_name}</span>}
                      <span>· {r.views} views</span>
                    </div>
                  </div>
                  <ArticleRowActions
                    id={r.id}
                    slug={r.slug}
                    status={r.status}
                    isBreaking={r.is_breaking}
                    isFeatured={r.is_featured}
                    canDelete={staff.role === "admin"}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <AdminPager page={page} total={count ?? 0} perPage={PER_PAGE} base="/admin/articles" params={params} />
    </>
  );
}
