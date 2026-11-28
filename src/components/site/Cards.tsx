import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { Play } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { ytThumb } from "@/lib/youtube";
import type { ArticleCard, Section } from "@/lib/types";

type SectionMap = Map<number, Section>;

export function sectionMap(sections: Section[]): SectionMap {
  return new Map(sections.map((s) => [s.id, s]));
}

function thumbOf(a: ArticleCard) {
  if (a.cover_url) return a.cover_url;
  if (a.youtube_id) return ytThumb(a.youtube_id);
  return null;
}

export function Thumb({
  article,
  section,
  sizes,
  priority,
  className,
}: {
  article: ArticleCard;
  section?: Section;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const src = thumbOf(article);
  const hasVideo = Boolean(article.youtube_id || article.video_url);
  return (
    <div className={clsx("relative overflow-hidden bg-paper-2", className)}>
      {src ? (
        <Image
          src={src}
          alt={article.cover_alt || article.title}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        // No photo: a typographic plate in the section colour rather than a stock icon
        <div
          className="absolute inset-0 flex items-end p-3"
          style={{ background: section?.color ?? "#13213f" }}
        >
          <span className="font-serif font-extrabold text-white/90 text-2xl leading-none">
            {section?.name ?? "खबर"}
          </span>
        </div>
      )}
      {hasVideo && (
        <span className="absolute left-2 bottom-2 inline-flex items-center gap-1 rounded-sm bg-black/75 px-2 py-1 text-xs font-semibold text-white">
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden /> वीडियो
        </span>
      )}
    </div>
  );
}

export function Kicker({ section, className }: { section?: Section; className?: string }) {
  if (!section) return null;
  return (
    <span className={clsx("kicker", className)} style={{ color: section.color }}>
      {section.name}
    </span>
  );
}

function Meta({ a }: { a: ArticleCard }) {
  return (
    <span className="text-[13px] text-muted">
      {a.location && <span className="font-semibold text-ink-2">{a.location} · </span>}
      <time dateTime={a.published_at ?? undefined} suppressHydrationWarning>
        {timeAgo(a.published_at)}
      </time>
    </span>
  );
}

/** Big lead story — image left/top, large serif headline. */
export function LeadCard({ a, sections }: { a: ArticleCard; sections: SectionMap }) {
  const section = a.section_id ? sections.get(a.section_id) : undefined;
  return (
    <article className="group">
      <Link href={`/news/${a.slug}`} className="headline-link block">
        <Thumb article={a} section={section} sizes="(min-width:1024px) 760px, 100vw" priority className="aspect-[16/9]" />
        <div className="pt-3">
          <Kicker section={section} />
          <h2 className="headline text-[1.6rem] sm:text-[2.1rem] mt-1">{a.title}</h2>
          {a.summary && <p className="mt-2 text-ink-2 text-[17px] leading-relaxed line-clamp-3">{a.summary}</p>}
          <div className="mt-2"><Meta a={a} /></div>
        </div>
      </Link>
    </article>
  );
}

/** Standard card — image on top. */
export function StoryCard({ a, sections, priority }: { a: ArticleCard; sections: SectionMap; priority?: boolean }) {
  const section = a.section_id ? sections.get(a.section_id) : undefined;
  return (
    <article className="group">
      <Link href={`/news/${a.slug}`} className="headline-link block">
        <Thumb article={a} section={section} sizes="(min-width:1024px) 360px, (min-width:640px) 50vw, 100vw" priority={priority} className="aspect-[16/10]" />
        <div className="pt-2.5">
          <Kicker section={section} />
          <h3 className="headline text-[1.12rem] mt-0.5 line-clamp-3">{a.title}</h3>
          <div className="mt-1.5"><Meta a={a} /></div>
        </div>
      </Link>
    </article>
  );
}

/** Horizontal compact row — thumbnail right on mobile-friendly lists. */
export function RowCard({ a, sections, showKicker = true }: { a: ArticleCard; sections: SectionMap; showKicker?: boolean }) {
  const section = a.section_id ? sections.get(a.section_id) : undefined;
  return (
    <article className="group">
      <Link href={`/news/${a.slug}`} className="headline-link flex gap-3 items-start">
        <div className="flex-1 min-w-0">
          {showKicker && <Kicker section={section} />}
          <h3 className="headline text-[1.02rem] line-clamp-3">{a.title}</h3>
          <div className="mt-1"><Meta a={a} /></div>
        </div>
        <Thumb article={a} section={section} sizes="128px" className="w-28 sm:w-32 aspect-[4/3] shrink-0" />
      </Link>
    </article>
  );
}

/** Text-only list item with time — the "ताज़ा खबरें" rail. */
export function LatestItem({ a, sections }: { a: ArticleCard; sections: SectionMap }) {
  const section = a.section_id ? sections.get(a.section_id) : undefined;
  return (
    <li className="group relative pl-5 pb-3.5 border-l border-rule last:pb-0">
      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-brand bg-paper" aria-hidden />
      <time className="text-xs font-semibold text-brand" dateTime={a.published_at ?? undefined} suppressHydrationWarning>
        {timeAgo(a.published_at)}
      </time>
      {section && <span className="text-xs text-muted"> · {section.name}</span>}
      <Link href={`/news/${a.slug}`} className="block headline text-[0.98rem] leading-snug mt-0.5 hover:text-brand">
        {a.title}
      </Link>
    </li>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-rule py-12 px-6 text-center">
      <p className="font-serif text-xl font-bold text-ink">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}
