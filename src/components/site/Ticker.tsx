import Link from "next/link";
import type { ArticleCard } from "@/lib/types";

/** Breaking-news strip. Content is duplicated once so the CSS loop is seamless. */
export function Ticker({ items, fallback }: { items: ArticleCard[]; fallback: string[] }) {
  const entries =
    items.length > 0
      ? items.map((a) => ({ key: `a${a.id}`, text: a.title, href: `/news/${a.slug}` }))
      : fallback.filter(Boolean).map((t, i) => ({ key: `f${i}`, text: t, href: null as string | null }));
  if (entries.length === 0) return null;

  const duration = Math.max(25, entries.reduce((n, e) => n + e.text.length, 0) / 6);
  const row = (dup: boolean) =>
    entries.map((e) => (
      <span key={(dup ? "d" : "") + e.key} className="inline-flex items-center" aria-hidden={dup || undefined}>
        <span className="mx-4 h-1.5 w-1.5 rounded-full bg-gold" />
        {e.href ? (
          <Link href={e.href} tabIndex={dup ? -1 : undefined} className="hover:underline underline-offset-4">
            {e.text}
          </Link>
        ) : (
          e.text
        )}
      </span>
    ));

  return (
    <div className="bg-brand text-white">
      <div className="mx-auto max-w-7xl flex items-stretch">
        <span className="shrink-0 bg-ink px-3 sm:px-4 flex items-center text-[13px] sm:text-sm font-bold tracking-wide">
          <span className="mr-2 h-2 w-2 rounded-full bg-gold animate-pulse" aria-hidden />
          ब्रेकिंग
        </span>
        <div
          className="ticker relative flex-1 overflow-hidden py-2 text-[15px] font-medium"
          style={{ ["--ticker-duration" as string]: `${duration}s` }}
        >
          <div className="ticker-track">
            {row(false)}
            {row(true)}
          </div>
        </div>
      </div>
    </div>
  );
}
