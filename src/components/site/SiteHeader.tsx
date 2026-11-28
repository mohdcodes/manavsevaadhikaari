import Link from "next/link";
import { Phone, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { MobileMenu } from "@/components/site/MobileMenu";
import { formatPhone, todayLong } from "@/lib/format";
import type { Section, SiteSettings } from "@/lib/types";

export function SiteHeader({ sections, settings }: { sections: Section[]; settings: SiteSettings }) {
  const nav = sections.filter((s) => s.parent_id === null && s.show_in_nav);

  return (
    <header>
      {/* Top strip */}
      <div className="bg-navy text-white/85 text-[13px]">
        <div className="mx-auto max-w-7xl px-4 h-8 flex items-center justify-between gap-3">
          <span suppressHydrationWarning>{todayLong()}</span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-white/60">{settings.address}</span>
            <a href={`tel:+91${settings.phone.replace(/\D/g, "").slice(-10)}`} className="inline-flex items-center gap-1.5 hover:text-white">
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {formatPhone(settings.phone)}
            </a>
          </div>
        </div>
      </div>

      {/* Nameplate (desktop/tablet) */}
      <div className="hidden md:block border-b border-rule">
        <div className="mx-auto max-w-7xl px-4 py-5 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          <p className="text-sm text-muted leading-snug max-w-[16rem]">
            लखनऊ, उत्तर प्रदेश से
            <br />
            <span className="text-ink font-semibold">दैनिक समाचार</span>
          </p>
          <Link href="/" aria-label="मानवसेवा अधिकारी – होम">
            <Logo variant="nameplate" />
          </Link>
          <p className="justify-self-end text-right font-serif text-lg text-ink-2 italic">
            “{settings.tagline}”
          </p>
        </div>
      </div>

      {/* Sticky nav bar */}
      <div className="sticky top-0 z-40 bg-paper/95 backdrop-blur border-b-2 border-ink">
        <div className="mx-auto max-w-7xl px-4 h-14 flex items-center gap-3">
          <MobileMenu sections={sections} settings={settings} />
          <Link href="/" className="md:hidden" aria-label="होम">
            <Logo variant="compact" />
          </Link>
          <nav aria-label="मुख्य सेक्शन" className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar flex-1 text-[15px] font-semibold">
            <Link href="/" className="px-2.5 py-1.5 hover:text-brand">होम</Link>
            <Link href="/latest" className="px-2.5 py-1.5 text-brand hover:text-brand-dark whitespace-nowrap">ताज़ा खबरें</Link>
            {nav.map((s) => (
              <Link key={s.id} href={`/section/${s.slug}`} className="px-2.5 py-1.5 whitespace-nowrap hover:text-brand">
                {s.name}
              </Link>
            ))}
            <Link href="/videos" className="px-2.5 py-1.5 whitespace-nowrap hover:text-brand">वीडियो</Link>
          </nav>
          <Link href="/search" className="ml-auto md:ml-0 p-2 -mr-2 hover:text-brand" aria-label="खोजें">
            <Search className="h-5 w-5" />
          </Link>
        </div>

        {/* Mobile section strip */}
        <nav aria-label="सेक्शन" className="md:hidden border-t border-rule overflow-x-auto no-scrollbar">
          <div className="flex gap-1 px-3 py-1.5 text-sm font-semibold whitespace-nowrap">
            <Link href="/latest" className="px-2.5 py-1 rounded-full bg-brand text-white">ताज़ा</Link>
            {nav.map((s) => (
              <Link key={s.id} href={`/section/${s.slug}`} className="px-2.5 py-1">
                {s.name}
              </Link>
            ))}
            <Link href="/videos" className="px-2.5 py-1">वीडियो</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
