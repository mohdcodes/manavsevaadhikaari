import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { getBySections, getSectionBySlug, getSections } from "@/lib/data";
import { Breadcrumbs, Pagination } from "@/components/site/Misc";
import { StoryGrid } from "@/components/site/StoryGrid";
import { Sidebar } from "@/components/site/Sidebar";

export const revalidate = 60;
const PER_PAGE = 18;

export async function generateMetadata(props: PageProps<"/section/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const found = await getSectionBySlug(slug);
  if (!found) return { title: "सेक्शन नहीं मिला" };
  return {
    title: found.section.name,
    description: found.section.description || `${found.section.name} से जुड़ी ताज़ा खबरें – मानवसेवा अधिकारी।`,
    alternates: { canonical: `/section/${slug}` },
  };
}

export default async function SectionPage(props: PageProps<"/section/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const found = await getSectionBySlug(slug);
  if (!found) notFound();
  const { section, children, parent } = found;

  // A parent shows its own stories plus all its types; a type shows only itself.
  const ids = [section.id, ...children.map((c) => c.id)];
  const [{ items, total }, sections] = await Promise.all([getBySections(ids, page, PER_PAGE), getSections()]);

  const siblings = parent ? sections.filter((s) => s.parent_id === parent.id) : children;
  const tabsRoot = parent ?? section;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <Breadcrumbs items={parent ? [{ label: parent.name, href: `/section/${parent.slug}` }, { label: section.name }] : [{ label: section.name }]} />
        <div className="section-head mt-3" style={{ borderTopColor: section.color }}>
          <h1 className="font-serif font-extrabold text-3xl" style={{ color: section.color }}>{section.name}</h1>
        </div>
        {section.description && <p className="-mt-2 mb-4 text-muted">{section.description}</p>}

        {siblings.length > 0 && (
          <nav aria-label="प्रकार" className="mb-6 -mx-4 px-4 overflow-x-auto no-scrollbar">
            <div className="flex gap-2 whitespace-nowrap text-sm font-semibold">
              <Link href={`/section/${tabsRoot.slug}`}
                className={clsx("px-3.5 py-1.5 border", section.id === tabsRoot.id ? "bg-ink text-white border-ink" : "border-rule hover:border-ink")}>
                सभी
              </Link>
              {siblings.map((s) => (
                <Link key={s.id} href={`/section/${s.slug}`}
                  className={clsx("px-3.5 py-1.5 border", s.id === section.id ? "bg-ink text-white border-ink" : "border-rule hover:border-ink")}>
                  {s.name}
                </Link>
              ))}
            </div>
          </nav>
        )}

        <StoryGrid items={items} sections={sections} />
        <Pagination page={page} total={total} perPage={PER_PAGE} base={`/section/${slug}`} />
      </div>
      <div className="lg:sticky lg:top-20 lg:self-start"><Sidebar /></div>
    </div>
  );
}
