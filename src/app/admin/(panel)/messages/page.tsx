import type { Metadata } from "next";
import clsx from "clsx";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { formatDateTime, formatPhone } from "@/lib/format";
import { Badge, PageHeader } from "@/components/admin/ui";
import { AdminPager } from "@/components/admin/AdminPager";
import { MessageActions } from "@/components/admin/RowActions";

export const metadata: Metadata = { title: "Messages (संदेश)" };
const PER_PAGE = 30;

type Row = { id: number; name: string; phone: string; email: string; subject: string; body: string; is_read: boolean; created_at: string };

export default async function MessagesPage(props: PageProps<"/admin/messages">) {
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const { supabase } = await requireStaff();
  const { data, count } = await supabase
    .from("messages")
    .select("id,name,phone,email,subject,body,is_read,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <PageHeader title="Messages (संदेश)" description="Messages from the contact form — news tips, ads, complaints." />
      {rows.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">No messages. (कोई संदेश नहीं)</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((m) => {
            const digits = m.phone.replace(/\D/g, "");
            const wa = digits.length === 10 ? `91${digits}` : digits;
            return (
              <li key={m.id} className={clsx("rounded-lg border bg-white p-4", m.is_read ? "border-gray-200" : "border-[#b4141e] ring-1 ring-[#b4141e]/20")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{m.name}</span>
                  {!m.is_read && <Badge tone="red">New (नया)</Badge>}
                  {m.subject && <Badge>{m.subject}</Badge>}
                  <span className="ml-auto text-xs text-gray-500">{formatDateTime(m.created_at)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-[15px]">{m.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <a href={`tel:${digits}`} className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1 hover:border-gray-900"><Phone className="h-3.5 w-3.5" /> {formatPhone(m.phone)}</a>
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1 hover:border-gray-900"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
                  {m.email && <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1 hover:border-gray-900"><Mail className="h-3.5 w-3.5" /> {m.email}</a>}
                  <span className="flex-1" />
                  <MessageActions id={m.id} isRead={m.is_read} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <AdminPager page={page} total={count ?? 0} perPage={PER_PAGE} base="/admin/messages" />
    </>
  );
}
