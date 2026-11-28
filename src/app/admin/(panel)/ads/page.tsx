import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import type { Ad } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { AdsManager } from "@/components/admin/AdsManager";

export const metadata: Metadata = { title: "Ads (विज्ञापन)" };

export default async function AdsPage() {
  const { supabase } = await requireStaff();
  const { data } = await supabase.from("ads").select("*").order("placement").order("sort_order");
  return (
    <>
      <PageHeader title="Ads (विज्ञापन)" description="Each placement shows the active ad with the lowest order number." />
      <AdsManager ads={(data as Ad[]) ?? []} />
    </>
  );
}
