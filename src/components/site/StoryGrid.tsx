import { EmptyState, RowCard, StoryCard, sectionMap } from "@/components/site/Cards";
import type { ArticleCard, Section } from "@/lib/types";

/** First 3 as cards, rest as compact rows — works well on phones and desktop. */
export function StoryGrid({ items, sections, empty = "इस सेक्शन में अभी कोई खबर नहीं है।" }: { items: ArticleCard[]; sections: Section[]; empty?: string }) {
  const map = sectionMap(sections);
  if (items.length === 0) return <EmptyState title={empty} />;
  const top = items.slice(0, 3);
  const rest = items.slice(3);
  return (
    <>
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((a, i) => <StoryCard key={a.id} a={a} sections={map} priority={i === 0} />)}
      </div>
      {rest.length > 0 && (
        <div className="mt-8 grid gap-x-8 md:grid-cols-2 border-t border-rule">
          {rest.map((a) => (
            <div key={a.id} className="py-4 border-b border-rule">
              <RowCard a={a} sections={map} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
