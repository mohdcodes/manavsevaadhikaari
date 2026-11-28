import type { Metadata } from "next";
import { Search } from "lucide-react";
import { getSections, searchArticles } from "@/lib/data";
import { SectionHead } from "@/components/site/Misc";
import { StoryGrid } from "@/components/site/StoryGrid";

export const metadata: Metadata = { title: "खोजें", robots: { index: false } };

export default async function SearchPage(props: PageProps<"/search">) {
  const sp = await props.searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q ?? "").slice(0, 100);
  const [items, sections] = await Promise.all([q ? searchArticles(q) : Promise.resolve([]), getSections()]);

  return (
    <div className="max-w-5xl">
      <SectionHead as="h1" title="खबरें खोजें" />
      <form action="/search" className="flex gap-2 mb-8" role="search">
        <input
          name="q"
          defaultValue={q}
          autoFocus={!q}
          placeholder="जैसे: लखनऊ, चुनाव, हादसा…"
          className="flex-1 min-w-0 border-2 border-ink bg-white px-4 py-3 text-lg outline-none"
          aria-label="खोज शब्द"
        />
        <button className="bg-ink text-white px-5 inline-flex items-center gap-2 font-semibold hover:bg-brand">
          <Search className="h-5 w-5" /> <span className="hidden sm:inline">खोजें</span>
        </button>
      </form>
      {q && (
        <>
          <p className="mb-5 text-muted">“{q}” के लिए {items.length} नतीजे</p>
          <StoryGrid items={items} sections={sections} empty="कोई खबर नहीं मिली। दूसरा शब्द आज़माएं।" />
        </>
      )}
    </div>
  );
}
