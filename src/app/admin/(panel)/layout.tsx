import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) redirect("/admin/login");
  const { supabase, staff } = await requireStaff();

  const [comments, messages] = await Promise.all([
    supabase.from("comments").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("is_read", false),
  ]);

  return (
    <AdminShell staff={staff} counts={{ pendingComments: comments.count ?? 0, unreadMessages: messages.count ?? 0 }}>
      {children}
    </AdminShell>
  );
}
