import { Breadcrumbs } from "@/components/site/Misc";

export function InfoPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <Breadcrumbs items={[{ label: title }]} />
      <div className="section-head mt-3">
        <h1 className="font-serif font-extrabold text-3xl">{title}</h1>
      </div>
      {intro && <p className="text-lg text-ink-2 mb-6">{intro}</p>}
      <div className="article-body">{children}</div>
    </div>
  );
}
