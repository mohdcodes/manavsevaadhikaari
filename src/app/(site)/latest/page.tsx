import type { Metadata } from "next";
import { getLatestPage, getSections } from "@/lib/data";
import { SectionHead, Pagination } from "@/components/site/Misc";
import { StoryGrid } from "@/components/site/StoryGrid";
import { Sidebar } from "@/components/site/Sidebar";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "ताज़ा खबरें – Latest News",
  description: "देश, प्रदेश और दुनिया की सबसे ताज़ा खबरें – मानवसेवा अधिकारी।",
  alternates: { canonical: "/latest" },
};

const PER_PAGE = 18;

export default async function LatestPage(props: PageProps<"/latest">) {
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ items, total }, sections] = await Promise.all([getLatestPage(page, PER_PAGE), getSections()]);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <SectionHead as="h1" title="ताज़ा खबरें" color="#b4141e" />
        <p className="-mt-2 mb-6 text-muted">हर नई खबर, जैसे ही प्रकाशित हो — सबसे नई सबसे ऊपर।</p>
        <StoryGrid items={items} sections={sections} empty="अभी कोई खबर प्रकाशित नहीं हुई है।" />
        <Pagination page={page} total={total} perPage={PER_PAGE} base="/latest" />
      </div>
      <div className="lg:sticky lg:top-20 lg:self-start"><Sidebar /></div>
    </div>
  );
}
