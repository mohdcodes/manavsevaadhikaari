import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import type { Ad, SiteSettings } from "@/lib/types";

export function AdSlot({ ad, className = "" }: { ad: Ad | null; className?: string }) {
  if (!ad) return null;
  const img = (
    <Image
      src={ad.image_url}
      alt={ad.title}
      width={1200}
      height={300}
      sizes="(min-width:1024px) 970px, 100vw"
      className="w-full h-auto"
    />
  );
  return (
    <aside className={className} aria-label="विज्ञापन">
      <p className="text-[11px] tracking-widest text-muted text-center mb-1">विज्ञापन</p>
      {ad.link_url ? (
        <a href={ad.link_url} target="_blank" rel="noopener noreferrer sponsored">{img}</a>
      ) : (
        img
      )}
    </aside>
  );
}

export function FloatingContact({ settings }: { settings: SiteSettings }) {
  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-3">
      <a
        href={`tel:+91${settings.phone.replace(/\D/g, "").slice(-10)}`}
        aria-label="कॉल करें"
        className="grid place-items-center h-12 w-12 rounded-full bg-brand text-white shadow-lg hover:bg-brand-dark"
      >
        <Phone className="h-5 w-5" />
      </a>
      <a
        href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("नमस्ते, मैं मानवसेवा अधिकारी से संपर्क करना चाहता/चाहती हूं।")}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
        className="grid place-items-center h-12 w-12 rounded-full bg-[#1fa855] text-white shadow-lg hover:brightness-110"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>
    </div>
  );
}

export function SectionHead({
  title,
  href,
  color,
  as: Tag = "h2",
}: {
  title: string;
  href?: string;
  color?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="section-head" style={color ? { borderTopColor: color } : undefined}>
      <Tag className="font-serif font-extrabold text-[1.4rem] sm:text-2xl text-ink">{title}</Tag>
      {href && (
        <Link href={href} className="text-sm font-semibold text-brand hover:underline underline-offset-4 whitespace-nowrap">
          सभी देखें →
        </Link>
      )}
    </div>
  );
}

export function Pagination({ page, total, perPage, base }: { page: number; total: number; perPage: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const href = (p: number) => (p === 1 ? base : `${base}${base.includes("?") ? "&" : "?"}page=${p}`);
  return (
    <nav className="mt-10 flex items-center justify-center gap-2 text-[15px]" aria-label="पेज">
      {page > 1 && (
        <Link href={href(page - 1)} className="px-4 py-2 border border-ink hover:bg-ink hover:text-white">← पिछला</Link>
      )}
      <span className="px-3 text-muted">पेज {page} / {pages}</span>
      {page < pages && (
        <Link href={href(page + 1)} className="px-4 py-2 border border-ink hover:bg-ink hover:text-white">अगला →</Link>
      )}
    </nav>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="text-[13px] text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li><Link href="/" className="hover:text-brand">होम</Link></li>
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-1.5">
            <span aria-hidden>/</span>
            {i.href ? <Link href={i.href} className="hover:text-brand">{i.label}</Link> : <span className="text-ink-2">{i.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
