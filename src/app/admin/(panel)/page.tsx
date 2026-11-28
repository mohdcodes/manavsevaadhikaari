import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { daysAgoIso, timeAgo } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/admin/ui";

type Row = { id: number; title: string; status: "draft" | "published"; published_at: string | null; updated_at: string; views: number };

export default async function Dashboard(props: PageProps<"/admin">) {
  const sp = await props.searchParams;
  const { supabase, staff } = await requireStaff();
  const now = daysAgoIso(0);
  const weekAgo = daysAgoIso(7);

  const head = { count: "exact" as const, head: true };
  const [pub, drafts, week, pending, unread, recent, top] = await Promise.all([
    supabase.from("articles").select("id", head).eq("status", "published"),
    supabase.from("articles").select("id", head).eq("status", "draft"),
    supabase.from("articles").select("id", head).eq("status", "published").gte("published_at", weekAgo),
    supabase.from("comments").select("id", head).eq("status", "pending"),
    supabase.from("messages").select("id", head).eq("is_read", false),
    supabase.from("articles").select("id,title,status,published_at,updated_at,views").order("updated_at", { ascending: false }).limit(8),
    supabase
      .from("articles")
      .select("id,title,status,published_at,updated_at,views")
      .eq("status", "published")
      .lte("published_at", now)
      .gte("published_at", weekAgo)
      .order("views", { ascending: false })
      .limit(5),
  ]);

  const stats = [
    { label: "Published (प्रकाशित खबरें)", value: pub.count ?? 0, href: "/admin/articles?status=published" },
    { label: "Draft (ड्राफ्ट)", value: drafts.count ?? 0, href: "/admin/articles?status=draft" },
    { label: "This week (इस हफ़्ते)", value: week.count ?? 0, href: "/admin/articles" },
    { label: "Pending comments (कमेंट बाकी)", value: pending.count ?? 0, href: "/admin/comments" },
    { label: "New messages (नए संदेश)", value: unread.count ?? 0, href: "/admin/messages" },
  ];

  return (
    <>
      <PageHeader title={`Hello (नमस्ते), ${staff.name || "Team"}`} description="Manage today's news from here." />
      {sp.error === "admin-only" && (
        <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">That page is for admins only. (केवल एडमिन के लिए)</p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-lg border border-gray-200 bg-white p-4 hover:border-gray-900">
            <div className="text-3xl font-extrabold tabular-nums">{s.value}</div>
            <div className="mt-1 text-sm text-gray-600">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recently edited (हाल में बदली गई खबरें)" actions={<Link href="/admin/articles" className="text-sm font-semibold text-[#b4141e]">View all (सभी देखें)</Link>}>
          <ArticleList rows={(recent.data as Row[]) ?? []} empty="No stories yet. (अभी कोई खबर नहीं)" meta={(r) => timeAgo(r.updated_at)} />
        </Card>
        <Card title="Most read this week (सबसे ज़्यादा पढ़ी गईं)">
          <ArticleList rows={(top.data as Row[]) ?? []} empty="No data for this week yet." meta={(r) => `${r.views} views`} />
        </Card>
      </div>
    </>
  );
}

function ArticleList({ rows, empty, meta }: { rows: Row[]; empty: string; meta: (r: Row) => string }) {
  if (!rows.length) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <ul className="divide-y divide-gray-100 -my-2">
      {rows.map((r) => (
        <li key={r.id} className="flex items-start gap-3 py-2.5">
          <Link href={`/admin/articles/${r.id}`} className="flex-1 font-medium leading-snug hover:text-[#b4141e]">{r.title}</Link>
          <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-gray-500">
            {r.status === "draft" ? <Badge tone="amber">Draft (ड्राफ्ट)</Badge> : null}
            {meta(r)}
          </span>
        </li>
      ))}
    </ul>
  );
}
