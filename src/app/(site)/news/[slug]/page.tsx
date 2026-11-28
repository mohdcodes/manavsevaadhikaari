import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAd, getApprovedComments, getArticleBySlug, getRelated, getSections, getSettings } from "@/lib/data";
import { formatDateTime, readingMinutes, stripHtml, timeAgo } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { ytThumb } from "@/lib/youtube";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { Sidebar } from "@/components/site/Sidebar";
import { AdSlot, Breadcrumbs } from "@/components/site/Misc";
import { StoryCard, sectionMap } from "@/components/site/Cards";
import { CommentForm, ShareBar, ViewBeacon, YouTubeEmbed } from "@/components/site/ArticleClient";

export const revalidate = 60;

export async function generateMetadata(props: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const a = await getArticleBySlug(decodeURIComponent(slug));
  if (!a) return { title: "खबर नहीं मिली" };
  const description = a.summary || stripHtml(a.content).slice(0, 160);
  const image = a.cover_url ?? (a.youtube_id ? ytThumb(a.youtube_id) : undefined);
  return {
    title: a.title,
    description,
    alternates: { canonical: `/news/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.title,
      description,
      url: `/news/${a.slug}`,
      publishedTime: a.published_at ?? undefined,
      modifiedTime: a.updated_at,
      tags: a.tags,
      images: image ? [{ url: image, alt: a.cover_alt || a.title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: a.title, description, images: image ? [image] : undefined },
  };
}

export default async function ArticlePage(props: PageProps<"/news/[slug]">) {
  const { slug } = await props.params;
  const a = await getArticleBySlug(decodeURIComponent(slug));
  if (!a) notFound();

  const [sections, related, comments, settings, inAd] = await Promise.all([
    getSections(),
    getRelated(a),
    getApprovedComments(a.id),
    getSettings(),
    getAd("article"),
  ]);
  const map = sectionMap(sections);
  const section = a.section_id ? map.get(a.section_id) : undefined;
  const parent = section?.parent_id ? map.get(section.parent_id) : undefined;
  const url = `${SITE_URL}/news/${a.slug}`;
  const image = a.cover_url ?? (a.youtube_id ? ytThumb(a.youtube_id) : null);
  const edited = a.published_at && new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 10 * 60_000;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.title.slice(0, 110),
    description: a.summary || undefined,
    image: image ? [image] : undefined,
    datePublished: a.published_at,
    dateModified: a.updated_at,
    inLanguage: "hi-IN",
    mainEntityOfPage: url,
    articleSection: section?.name,
    keywords: a.tags.join(", ") || undefined,
    author: a.author_name
      ? { "@type": "Person", name: a.author_name }
      : { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png`, width: 512, height: 512 },
    },
    isAccessibleForFree: true,
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: SITE_NAME, url: SITE_URL },
      ...(parent ? [{ name: parent.name, url: `${SITE_URL}/section/${parent.slug}` }] : []),
      ...(section ? [{ name: section.name, url: `${SITE_URL}/section/${section.slug}` }] : []),
      { name: a.title, url },
    ].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
  };

  const crumbs = [
    ...(parent ? [{ label: parent.name, href: `/section/${parent.slug}` }] : []),
    ...(section ? [{ label: section.name, href: `/section/${section.slug}` }] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }} />
      <ViewBeacon id={a.id} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <Breadcrumbs items={crumbs} />

          <header className="mt-4">
            {section && (
              <Link href={`/section/${section.slug}`} className="kicker" style={{ color: section.color }}>
                {section.name}
              </Link>
            )}
            <h1 className="headline text-[1.75rem] leading-[1.3] sm:text-[2.5rem] sm:leading-[1.25] mt-1">{a.title}</h1>
            {a.summary && (
              <p className="mt-3 text-[1.15rem] sm:text-xl text-ink-2 leading-relaxed border-l-4 border-brand pl-4">
                {a.summary}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted border-y border-rule py-3">
              <span className="font-semibold text-ink">{a.author_name || "मानवसेवा अधिकारी डेस्क"}</span>
              {a.location && <span>· {a.location}</span>}
              <span>
                · <time dateTime={a.published_at ?? undefined}>{formatDateTime(a.published_at)}</time>
              </span>
              {edited && (
                <span>
                  · अपडेट: <time dateTime={a.updated_at}>{timeAgo(a.updated_at)}</time>
                </span>
              )}
              <span>· {readingMinutes(a.content)} मिनट में पढ़ें</span>
            </div>
            <div className="mt-4">
              <ShareBar url={url} title={a.title} />
            </div>
          </header>

          <div className="mt-6">
            {a.youtube_id ? (
              <YouTubeEmbed id={a.youtube_id} title={a.title} />
            ) : a.video_url ? (
              <video
                src={a.video_url}
                poster={a.cover_url ?? undefined}
                controls
                playsInline
                preload="metadata"
                className="w-full aspect-video bg-black"
              />
            ) : a.cover_url ? (
              <figure>
                <div className="relative aspect-[16/9] bg-paper-2">
                  <Image src={a.cover_url} alt={a.cover_alt || a.title} fill priority sizes="(min-width:1024px) 860px, 100vw" className="object-cover" />
                </div>
                {a.cover_caption && <figcaption className="mt-2 text-sm text-muted">{a.cover_caption}</figcaption>}
              </figure>
            ) : null}
          </div>

          <div className="article-body mt-7" dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(a.content) }} />

          {a.gallery.length > 0 && (
            <section className="mt-10" aria-label="फोटो गैलरी">
              <h2 className="font-serif font-extrabold text-xl mb-3">फोटो गैलरी</h2>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {a.gallery.map((g, i) => (
                  <figure key={g.url + i}>
                    <a href={g.url} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] bg-paper-2">
                      <Image src={g.url} alt={g.caption || `${a.title} – फोटो ${i + 1}`} fill sizes="(min-width:640px) 280px, 50vw" className="object-cover" />
                    </a>
                    {g.caption && <figcaption className="mt-1 text-xs text-muted">{g.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {a.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              {a.tags.map((t) => (
                <Link key={t} href={`/tag/${encodeURIComponent(t)}`} className="text-sm px-3 py-1 border border-rule hover:border-ink">
                  #{t}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-8 p-4 bg-paper-2 border-l-4 border-gold text-[15px]">
            अपने इलाके की खबर या जन-समस्या हमें भेजें — WhatsApp:{" "}
            <a className="font-semibold text-brand" href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
              {settings.whatsapp.slice(-10)}
            </a>
          </div>

          <AdSlot ad={inAd} className="mt-8" />

          <section className="mt-12" aria-labelledby="comments-h">
            <div className="section-head">
              <h2 id="comments-h" className="font-serif font-extrabold text-xl">आपकी राय ({comments.length})</h2>
            </div>
            <div className="grid gap-8 md:grid-cols-2">
              <CommentForm articleId={a.id} />
              <ul className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
                {comments.length === 0 && <li className="text-muted text-sm">अभी कोई कमेंट नहीं। पहली राय आप दें।</li>}
                {comments.map((c) => (
                  <li key={c.id} className="border-b border-rule pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold">{c.name}</span>
                      <time className="text-xs text-muted" dateTime={c.created_at}>{timeAgo(c.created_at)}</time>
                    </div>
                    <p className="mt-1 text-[15px] text-ink-2 whitespace-pre-line">{c.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {related.length > 0 && (
            <section className="mt-12">
              <div className="section-head">
                <h2 className="font-serif font-extrabold text-xl">इस सेक्शन की और खबरें</h2>
              </div>
              <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((r) => <StoryCard key={r.id} a={r} sections={map} />)}
              </div>
            </section>
          )}
        </article>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Sidebar excludeId={a.id} />
        </div>
      </div>
    </>
  );
}
