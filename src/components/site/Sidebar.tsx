import Link from "next/link";
import { getAd, getLatest, getMostRead, getSections } from "@/lib/data";
import { LatestItem, sectionMap } from "@/components/site/Cards";
import { AdSlot } from "@/components/site/Misc";

/** Right rail used on article/section pages: ताज़ा खबरें + सबसे ज़्यादा पढ़ी गई + ad. */
export async function Sidebar({ excludeId }: { excludeId?: number }) {
  const [latest, mostRead, sections, ad] = await Promise.all([
    getLatest(9),
    getMostRead(5),
    getSections(),
    getAd("sidebar"),
  ]);
  const map = sectionMap(sections);
  const items = latest.filter((a) => a.id !== excludeId).slice(0, 8);

  return (
    <aside className="space-y-10">
      <section>
        <div className="section-head" style={{ borderTopColor: "#b4141e" }}>
          <h2 className="font-serif font-extrabold text-xl">ताज़ा खबरें</h2>
          <Link href="/latest" className="text-sm font-semibold text-brand">सभी →</Link>
        </div>
        {items.length ? (
          <ol className="ml-1">{items.map((a) => <LatestItem key={a.id} a={a} sections={map} />)}</ol>
        ) : (
          <p className="text-muted text-sm">अभी कोई खबर नहीं।</p>
        )}
      </section>

      <AdSlot ad={ad} />

      {mostRead.length > 0 && (
        <section>
          <div className="section-head">
            <h2 className="font-serif font-extrabold text-xl">सबसे ज़्यादा पढ़ी गईं</h2>
          </div>
          <ol className="space-y-4">
            {mostRead.map((a, i) => (
              <li key={a.id} className="flex gap-3">
                <span className="font-serif text-3xl font-extrabold text-rule leading-none w-7 shrink-0">{i + 1}</span>
                <Link href={`/news/${a.slug}`} className="headline text-[0.98rem] leading-snug hover:text-brand">
                  {a.title}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </aside>
  );
}
