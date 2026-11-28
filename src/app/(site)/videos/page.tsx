import type { Metadata } from "next";
import Link from "next/link";
import { getSections, getVideos } from "@/lib/data";
import { EmptyState, Thumb, sectionMap } from "@/components/site/Cards";
import { SectionHead } from "@/components/site/Misc";
import { timeAgo } from "@/lib/format";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "वीडियो खबरें",
  description: "मानवसेवा अधिकारी की वीडियो रिपोर्ट और वीडियो खबरें।",
  alternates: { canonical: "/videos" },
};

export default async function VideosPage(props: PageProps<"/videos">) {
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const per = 24;
  const [items, sections] = await Promise.all([getVideos(per + 1, (page - 1) * per), getSections()]);
  const map = sectionMap(sections);
  const hasNext = items.length > per;

  return (
    <div>
      <SectionHead as="h1" title="वीडियो" />
      {items.length === 0 ? (
        <EmptyState title="अभी कोई वीडियो नहीं है।" />
      ) : (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, per).map((a) => (
            <Link key={a.id} href={`/news/${a.slug}`} className="group block headline-link">
              <Thumb article={a} section={a.section_id ? map.get(a.section_id) : undefined} sizes="(min-width:1024px) 300px, (min-width:640px) 50vw, 100vw" className="aspect-video" />
              <h2 className="headline mt-2 text-[1.05rem] line-clamp-3">{a.title}</h2>
              <p className="text-[13px] text-muted mt-1">{timeAgo(a.published_at)}</p>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-10 flex justify-center gap-3">
        {page > 1 && <Link className="px-4 py-2 border border-ink" href={page === 2 ? "/videos" : `/videos?page=${page - 1}`}>← पिछला</Link>}
        {hasNext && <Link className="px-4 py-2 border border-ink" href={`/videos?page=${page + 1}`}>अगला →</Link>}
      </div>
    </div>
  );
}
