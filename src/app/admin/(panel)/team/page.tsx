import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import type { StaffRole } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { TeamManager, type Member } from "@/components/admin/TeamManager";

export const metadata: Metadata = { title: "Team (टीम)" };

export default async function TeamPage() {
  const { supabase, staff } = await requireAdmin();
  const { data } = await supabase.from("staff").select("user_id,full_name,role,created_at").order("created_at");
  const rows = (data as { user_id: string; full_name: string; role: StaffRole; created_at: string }[]) ?? [];

  // Emails live in auth.users, readable only with the secret key.
  const svc = adminClient();
  const emails = new Map<string, string>();
  if (svc) {
    const { data: users } = await svc.auth.admin.listUsers({ perPage: 1000 });
    users?.users.forEach((u) => emails.set(u.id, u.email ?? ""));
  }

  const members: Member[] = rows.map((r) => ({ userId: r.user_id, name: r.full_name, role: r.role, email: emails.get(r.user_id) ?? "", createdAt: r.created_at }));

  return (
    <>
      <PageHeader title="Team (टीम)" description="Admins can do everything. Editors can manage news, media, comments, messages and ads, but cannot delete stories or change sections, team or settings." />
      {!svc && (
        <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Set <code>SUPABASE_SECRET_KEY</code> on the server to add new members.
        </p>
      )}
      <TeamManager members={members} selfId={staff.userId} canCreate={Boolean(svc)} />
    </>
  );
}
