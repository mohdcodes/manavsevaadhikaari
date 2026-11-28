import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StaffRole } from "@/lib/types";

export type StaffSession = {
  userId: string;
  email: string;
  name: string;
  role: StaffRole;
};

/** Signed-in user + staff row (null if not signed in; staff null if not staff). */
export const getAuth = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: staff } = await supabase
    .from("staff")
    .select("full_name, role")
    .eq("user_id", claims.sub)
    .maybeSingle();
  const row = staff as { full_name: string; role: StaffRole } | null;
  return {
    supabase,
    userId: claims.sub as string,
    email: (claims.email as string) ?? "",
    staff: row ? ({ userId: claims.sub, email: (claims.email as string) ?? "", name: row.full_name, role: row.role } as StaffSession) : null,
  };
});

export async function requireStaff() {
  const auth = await getAuth();
  if (!auth) redirect("/admin/login");
  if (!auth.staff) redirect("/admin/no-access");
  return { supabase: auth.supabase, staff: auth.staff };
}

export async function requireAdmin() {
  const ctx = await requireStaff();
  if (ctx.staff.role !== "admin") redirect("/admin?error=admin-only");
  return ctx;
}
