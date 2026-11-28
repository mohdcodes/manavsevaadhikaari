import type { Metadata } from "next";
import { getByTag, getSections } from "@/lib/data";
import { Pagination, SectionHead } from "@/components/site/Misc";
import { StoryGrid } from "@/components/site/StoryGrid";

export const revalidate = 60;

export async function generateMetadata(props: PageProps<"/tag/[tag]">): Promise<Metadata> {
  const { tag } = await props.params;
  const t = decodeURIComponent(tag);
  return { title: `#${t} – खबरें`, alternates: { canonical: `/tag/${tag}` } };
}

export default async function TagPage(props: PageProps<"/tag/[tag]">) {
  const { tag } = await props.params;
  const t = decodeURIComponent(tag);
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ items, total }, sections] = await Promise.all([getByTag(t, page), getSections()]);
  return (
    <div>
      <SectionHead as="h1" title={`#${t}`} />
      <StoryGrid items={items} sections={sections} empty="इस टैग में कोई खबर नहीं।" />
      <Pagination page={page} total={total} perPage={18} base={`/tag/${tag}`} />
    </div>
  );
}
