import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LogoMark } from "@/components/Logo";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Log in (लॉगिन)" };

export default async function LoginPage(props: PageProps<"/admin/login">) {
  const sp = await props.searchParams;
  const rawNext = typeof sp.next === "string" ? sp.next : "/admin";
  const next = rawNext.startsWith("/admin") && !rawNext.startsWith("//") && rawNext !== "/admin/login" ? rawNext : "/admin";

  if (isSupabaseConfigured) {
    const auth = await getAuth();
    if (auth?.staff) redirect(next);
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-[#13213f] px-4 py-10 font-sans">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          <LogoMark className="h-16 w-16" />
          <h1 className="mt-3 font-serif text-2xl font-extrabold">मानवसेवा अधिकारी</h1>
          <p className="text-sm text-white/60">Log in to the admin panel (एडमिन पैनल में लॉगिन करें)</p>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-xl">
          {isSupabaseConfigured ? (
            <LoginForm next={next} />
          ) : (
            <p className="text-sm text-red-700">
              Supabase is not configured. Fill <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in <code>.env.local</code>, then restart the server.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
