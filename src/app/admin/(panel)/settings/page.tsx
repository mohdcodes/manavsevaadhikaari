import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { PasswordForm, SettingsForm } from "@/components/admin/SettingsForm";

export const metadata: Metadata = { title: "Settings (सेटिंग्स)" };

export default async function SettingsPage() {
  const { supabase, staff } = await requireStaff();
  const isAdmin = staff.role === "admin";
  let settings = DEFAULT_SETTINGS;
  if (isAdmin) {
    const { data } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
    settings = { ...DEFAULT_SETTINGS, ...((data as { data?: Partial<SiteSettings> } | null)?.data ?? {}) };
  }

  return (
    <>
      <PageHeader title="Settings (सेटिंग्स)" description={isAdmin ? "Website contact details, social links and legal information." : "Change your password."} />
      <div className="space-y-6">
        {isAdmin && <SettingsForm initial={settings} />}
        <PasswordForm email={staff.email} />
      </div>
    </>
  );
}
