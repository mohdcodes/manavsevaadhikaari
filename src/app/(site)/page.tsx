import Link from "next/link";
import { getAd, getBySections, getFeatured, getLatest, getMostRead, getSections, getVideos } from "@/lib/data";
import { EmptyState, LatestItem, LeadCard, RowCard, StoryCard, Thumb, sectionMap } from "@/components/site/Cards";
import { AdSlot, SectionHead } from "@/components/site/Misc";
import { isSupabaseConfigured } from "@/lib/env";
import type { ArticleCard, Section } from "@/lib/types";

export const revalidate = 60;

export default async function HomePage() {
  const [sections, latest, featured, videos, mostRead, midAd] = await Promise.all([
    getSections(),
    getLatest(24),
    getFeatured(4),
    getVideos(4),
    getMostRead(5),
    getAd("home_middle"),
  ]);
  const map = sectionMap(sections);

  if (latest.length === 0) {
    return (
      <EmptyState title="अभी कोई खबर प्रकाशित नहीं हुई है">
        {isSupabaseConfigured ? (
          <>एडमिन पैनल से पहली खबर प्रकाशित करें: <Link className="text-brand underline" href="/admin">/admin</Link></>
        ) : (
          <>Supabase कनेक्ट नहीं है — <code>.env.local</code> में keys जोड़ें (README देखें)।</>
        )}
      </EmptyState>
    );
  }

  // Lead = newest featured story, else newest story. Avoid repeating it below.
  const lead = featured[0] ?? latest[0];
  const seconds = [...featured.slice(1), ...latest.filter((a) => a.id !== lead.id)]
    .filter((a, i, arr) => arr.findIndex((b) => b.id === a.id) === i)
    .slice(0, 3);
  const used = new Set([lead.id, ...seconds.map((a) => a.id)]);
  const rail = latest.slice(0, 10);

  const homeSections = sections.filter((s) => s.parent_id === null && s.show_on_home);
  const blocks = await Promise.all(
    homeSections.map(async (s) => {
      const ids = [s.id, ...sections.filter((c) => c.parent_id === s.id).map((c) => c.id)];
      const { items } = await getBySections(ids, 1, 5);
      return { section: s, items };
    }),
  );

  return (
    <div className="space-y-12">
      {/* Top: lead + seconds | ताज़ा खबरें rail */}
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:divide-x lg:divide-rule">
          <LeadCard a={lead} sections={map} />
          <div className="space-y-5 lg:pl-6 divide-y divide-rule [&>*]:pt-5 [&>*:first-child]:pt-0">
            {seconds.map((a) => <RowCard key={a.id} a={a} sections={map} />)}
          </div>
        </div>

        <aside className="lg:border-l lg:border-rule lg:pl-6" aria-labelledby="latest-rail">
          <div className="section-head" style={{ borderTopColor: "#b4141e" }}>
            <h2 id="latest-rail" className="font-serif font-extrabold text-xl flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand animate-pulse" aria-hidden />
              ताज़ा खबरें
            </h2>
            <Link href="/latest" className="text-sm font-semibold text-brand">सभी →</Link>
          </div>
          <ol className="ml-1">{rail.map((a) => <LatestItem key={a.id} a={a} sections={map} />)}</ol>
        </aside>
      </section>

      {/* More top stories */}
      <MoreStories items={latest.filter((a) => !used.has(a.id)).slice(0, 4)} map={map} />

      <AdSlot ad={midAd} className="max-w-4xl mx-auto" />

      {videos.length > 0 && (
        <section className="bg-ink text-white -mx-4 px-4 py-8 sm:mx-0 sm:px-6">
          <div className="flex items-baseline justify-between border-t-[3px] border-gold pt-2 mb-5">
            <h2 className="font-serif font-extrabold text-2xl">वीडियो</h2>
            <Link href="/videos" className="text-sm font-semibold text-gold">सभी वीडियो →</Link>
          </div>
          <div className="grid gap-5 grid-cols-2 lg:grid-cols-4">
            {videos.map((a) => (
              <Link key={a.id} href={`/news/${a.slug}`} className="group block">
                <Thumb article={a} section={a.section_id ? map.get(a.section_id) : undefined} sizes="(min-width:1024px) 300px, 50vw" className="aspect-video" />
                <h3 className="mt-2 font-serif font-bold leading-snug line-clamp-3 group-hover:text-gold">{a.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Section blocks */}
      <div className="grid gap-12 lg:grid-cols-2">
        {blocks.filter((b) => b.items.length > 0).map((b) => (
          <SectionBlock key={b.section.id} section={b.section} items={b.items} map={map} />
        ))}
      </div>

      {mostRead.length > 0 && (
        <section>
          <SectionHead title="सबसे ज़्यादा पढ़ी गईं" />
          <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
            {mostRead.map((a, i) => (
              <li key={a.id} className="flex gap-3">
                <span className="font-serif text-4xl font-extrabold text-brand/25 leading-none">{i + 1}</span>
                <Link href={`/news/${a.slug}`} className="headline text-[1rem] leading-snug hover:text-brand">{a.title}</Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function MoreStories({ items, map }: { items: ArticleCard[]; map: ReturnType<typeof sectionMap> }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-rule pt-6">
      {items.map((a) => <StoryCard key={a.id} a={a} sections={map} />)}
    </section>
  );
}

function SectionBlock({ section, items, map }: { section: Section; items: ArticleCard[]; map: ReturnType<typeof sectionMap> }) {
  const [first, ...rest] = items;
  return (
    <section aria-labelledby={`sec-${section.id}`}>
      <div className="section-head" style={{ borderTopColor: section.color }}>
        <h2 id={`sec-${section.id}`} className="font-serif font-extrabold text-2xl" style={{ color: section.color }}>
          {section.name}
        </h2>
        <Link href={`/section/${section.slug}`} className="text-sm font-semibold text-brand whitespace-nowrap">सभी देखें →</Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <StoryCard a={first} sections={map} />
        <div className="space-y-4 divide-y divide-rule [&>*]:pt-4 [&>*:first-child]:pt-0">
          {rest.map((a) => <RowCard key={a.id} a={a} sections={map} showKicker={false} />)}
        </div>
      </div>
    </section>
  );
}
