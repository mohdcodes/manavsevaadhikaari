import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requireStaff } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { AdminPager } from "@/components/admin/AdminPager";
import { CommentActions } from "@/components/admin/RowActions";

export const metadata: Metadata = { title: "Comments (कमेंट्स)" };
const PER_PAGE = 30;
const TABS = [
  { v: "pending", label: "Pending (बाकी)" },
  { v: "approved", label: "Approved (मंज़ूर)" },
  { v: "spam", label: "Spam (स्पैम)" },
] as const;

type Row = { id: number; name: string; body: string; status: "pending" | "approved" | "spam"; created_at: string; articles: { id: number; title: string; slug: string } | null };

export default async function CommentsPage(props: PageProps<"/admin/comments">) {
  const sp = await props.searchParams;
  const status = TABS.some((t) => t.v === sp.status) ? (sp.status as Row["status"]) : "pending";
  const page = Math.max(1, Number(sp.page) || 1);
  const { supabase } = await requireStaff();

  const { data, count } = await supabase
    .from("comments")
    .select("id,name,body,status,created_at,articles(id,title,slug)", { count: "exact" })
    .eq("status", status)
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data as unknown as Row[]) ?? [];

  return (
    <>
      <PageHeader title="Comments (कमेंट्स)" description="Reader comments appear on the website only after approval." />
      <div className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <Link key={t.v} href={`/admin/comments?status=${t.v}`}
            className={clsx("rounded-md border px-3 py-1.5 text-sm font-semibold", status === t.v ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white hover:border-gray-900")}>
            {t.label}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">No comments here. (कोई कमेंट नहीं)</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-bold">{c.name}</span>
                <span className="text-gray-500">{timeAgo(c.created_at)}</span>
                {c.articles && (
                  <span className="text-gray-500">
                    · <a href={`/news/${c.articles.slug}`} target="_blank" rel="noopener" className="hover:text-[#b4141e]">{c.articles.title}</a>
                  </span>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line text-[15px]">{c.body}</p>
              <div className="mt-3"><CommentActions id={c.id} status={c.status} /></div>
            </li>
          ))}
        </ul>
      )}
      <AdminPager page={page} total={count ?? 0} perPage={PER_PAGE} base="/admin/comments" params={new URLSearchParams({ status })} />
    </>
  );
}
