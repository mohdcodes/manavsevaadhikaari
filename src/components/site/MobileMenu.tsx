"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { WhatsAppIcon } from "@/components/icons";
import type { Section, SiteSettings } from "@/lib/types";

export function MobileMenu({ sections, settings }: { sections: Section[]; settings: SiteSettings }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const top = sections.filter((s) => s.parent_id === null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="p-2 -ml-2 lg:hidden"
        aria-label="मेन्यू खोलें"
        aria-expanded={open}
      >
        <Menu className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="मेन्यू">
          <button className="absolute inset-0 bg-black/50" aria-label="बंद करें" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-sm bg-paper shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-4 h-14 border-b-2 border-ink">
              <Logo variant="compact" />
              <button onClick={() => setOpen(false)} className="p-2 -mr-2" aria-label="बंद करें">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-2 text-[17px]">
              <Link href="/" className="block py-2.5 border-b border-rule font-semibold">होम</Link>
              <Link href="/latest" className="block py-2.5 border-b border-rule font-semibold text-brand">ताज़ा खबरें</Link>
              {top.map((s) => {
                const kids = sections.filter((c) => c.parent_id === s.id);
                return (
                  <div key={s.id} className="border-b border-rule">
                    <Link href={`/section/${s.slug}`} className="flex items-center gap-2 py-2.5 font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      {s.name}
                    </Link>
                    {kids.length > 0 && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 pb-2.5 pl-4.5 text-[15px] text-ink-2">
                        {kids.map((k) => (
                          <Link key={k.id} href={`/section/${k.slug}`}>{k.name}</Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <Link href="/videos" className="block py-2.5 border-b border-rule font-semibold">वीडियो</Link>
              <div className="py-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px] text-ink-2">
                <Link href="/about">हमारे बारे में</Link>
                <Link href="/contact">संपर्क करें</Link>
                <Link href="/advertise">विज्ञापन दें</Link>
                <Link href="/grievance">शिकायत निवारण</Link>
              </div>
            </nav>
            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="m-4 flex items-center justify-center gap-2 rounded bg-[#1fa855] text-white py-3 font-semibold"
            >
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp पर खबर भेजें
            </a>
          </div>
        </div>
      )}
    </>
  );
}
