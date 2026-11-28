"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Film, ImagePlus, Trash2, X } from "lucide-react";
import { deleteArticle, saveArticle, type ArticleInput } from "@/app/actions/admin";
import type { Article, GalleryItem, Section } from "@/lib/types";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";
import { isFuture } from "@/lib/format";
import { RichEditor } from "@/components/admin/RichEditor";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Badge, Button, Card, Field, Toggle, fromLocalInput, inputCls, toLocalInput, useToast } from "@/components/admin/ui";

type SectionOption = Pick<Section, "id" | "name" | "parent_id" | "is_active">;

type Form = {
  title: string;
  slug: string;
  summary: string;
  content: string;
  cover_url: string | null;
  cover_alt: string;
  cover_caption: string;
  video_url: string | null;
  youtube: string;
  gallery: GalleryItem[];
  section_id: number | null;
  tags: string;
  location: string;
  author_name: string;
  is_breaking: boolean;
  is_featured: boolean;
  published_at: string; // datetime-local value
};

function initial(a: Article | null, author: string): Form {
  return {
    title: a?.title ?? "",
    slug: a?.slug ?? "",
    summary: a?.summary ?? "",
    content: a?.content ?? "",
    cover_url: a?.cover_url ?? null,
    cover_alt: a?.cover_alt ?? "",
    cover_caption: a?.cover_caption ?? "",
    video_url: a?.video_url ?? null,
    youtube: a?.youtube_id ? `https://www.youtube.com/watch?v=${a.youtube_id}` : "",
    gallery: a?.gallery ?? [],
    section_id: a?.section_id ?? null,
    tags: (a?.tags ?? []).join(", "),
    location: a?.location ?? "",
    author_name: a?.author_name ?? author,
    is_breaking: a?.is_breaking ?? false,
    is_featured: a?.is_featured ?? false,
    published_at: toLocalInput(a?.published_at),
  };
}

export function ArticleEditor({ article, sections, defaultAuthor, canDelete = false }: { article: Article | null; sections: SectionOption[]; defaultAuthor: string; canDelete?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<Form>(() => initial(article, defaultAuthor));
  const [saved, setSaved] = useState(() => JSON.stringify(initial(article, defaultAuthor)));
  const [id, setId] = useState(article?.id);
  const [status, setStatus] = useState<"draft" | "published">(article?.status ?? "draft");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [pending, start] = useTransition();
  const [picker, setPicker] = useState<null | "cover" | "video" | "gallery">(null);
  const [error, setError] = useState("");

  const set = useCallback(<K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v })), []);
  const dirty = JSON.stringify(form) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useCallback(
    (nextStatus: "draft" | "published") => {
      setError("");
      const input: ArticleInput = {
        id,
        title: form.title,
        slug: form.slug && form.slug !== slug ? form.slug : undefined,
        summary: form.summary,
        content: form.content,
        cover_url: form.cover_url,
        cover_alt: form.cover_alt,
        cover_caption: form.cover_caption,
        video_url: form.video_url,
        youtube: form.youtube,
        gallery: form.gallery,
        section_id: form.section_id,
        tags: form.tags.split(/[,،]/).map((t) => t.trim()).filter(Boolean),
        location: form.location,
        author_name: form.author_name,
        status: nextStatus,
        is_breaking: form.is_breaking,
        is_featured: form.is_featured,
        published_at: fromLocalInput(form.published_at),
      };
      start(async () => {
        const r = await saveArticle(input);
        if (!r.ok) {
          setError(r.error);
          toast(r.error, "error");
          return;
        }
        const data = r.data!;
        const snapshot = { ...form, slug: data.slug };
        setForm(snapshot);
        setSaved(JSON.stringify(snapshot));
        setSlug(data.slug);
        setStatus(nextStatus);
        toast(nextStatus === "published" ? "Story published / updated (खबर प्रकाशित हुई)" : "Draft saved (ड्राफ्ट सेव हुआ)");
        if (!id) {
          setId(data.id);
          router.replace(`/admin/articles/${data.id}`);
        }
      });
    },
    [form, id, router, slug, toast],
  );

  // Ctrl/Cmd+S keeps the current status.
  const saveRef = useRef(save);
  const statusRef = useRef(status);
  useEffect(() => {
    saveRef.current = save;
    statusRef.current = status;
  }, [save, status]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current(statusRef.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const scheduled = isFuture(fromLocalInput(form.published_at));
  const ytId = parseYouTubeId(form.youtube);

  const sectionOptions = useMemo(() => {
    const parents = sections.filter((s) => !s.parent_id);
    return parents.flatMap((p) => [p, ...sections.filter((c) => c.parent_id === p.id)]);
  }, [sections]);

  const moveGallery = (i: number, dir: -1 | 1) =>
    setForm((f) => {
      const g = [...f.gallery];
      const j = i + dir;
      if (j < 0 || j >= g.length) return f;
      [g[i], g[j]] = [g[j], g[i]];
      return { ...f, gallery: g };
    });

  return (
    <div className="pb-24">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href="/admin/articles" className="text-sm text-gray-600 hover:text-gray-900">← All news (सभी खबरें)</Link>
        <span className="flex-1" />
        {id ? (status === "published" ? (scheduled ? <Badge tone="blue">Scheduled (शेड्यूल)</Badge> : <Badge tone="green">Published (प्रकाशित)</Badge>) : <Badge tone="amber">Draft (ड्राफ्ट)</Badge>) : <Badge>New (नई)</Badge>}
        {dirty && <Badge tone="red">Unsaved changes (बदलाव सेव नहीं हुए)</Badge>}
        {id && status === "published" && !scheduled && (
          <a href={`/news/${slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm font-semibold text-[#b4141e]">
            View on website (वेबसाइट पर देखें) <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Field label="Headline (शीर्षक)" hint={`${form.title.length}/300 · Keep it short and clear; 60–90 characters is best`}>
            <textarea value={form.title} onChange={(e) => set("title", e.target.value.replace(/\n/g, " "))} rows={2} maxLength={300}
              placeholder="e.g. लखनऊ में तेज़ बारिश से कई इलाकों में जलभराव"
              className={`${inputCls} font-serif text-xl font-bold leading-snug`} />
          </Field>
          <Field label="Summary (सारांश)" hint="The key point in 1–2 lines. Shown on Google and in WhatsApp shares.">
            <textarea value={form.summary} onChange={(e) => set("summary", e.target.value)} rows={3} maxLength={600} className={inputCls} />
          </Field>
          <div>
            <span className="mb-1 block text-sm font-semibold text-gray-800">Full story (पूरी खबर)</span>
            <RichEditor value={form.content} onChange={(html) => set("content", html)} />
          </div>

          <Card title="Photo gallery (फोटो गैलरी)" actions={<Button size="sm" variant="secondary" onClick={() => setPicker("gallery")}><ImagePlus className="h-4 w-4" /> Add photos (फोटो जोड़ें)</Button>}>
            {form.gallery.length === 0 ? (
              <p className="text-sm text-gray-500">No photos in the gallery. (Optional)</p>
            ) : (
              <ul className="space-y-3">
                {form.gallery.map((g, i) => (
                  <li key={g.url + i} className="flex gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.url} alt="" className="h-20 w-28 shrink-0 rounded object-cover bg-gray-100" />
                    <div className="flex-1 space-y-2">
                      <input value={g.caption ?? ""} placeholder="Caption (कैप्शन) — optional" maxLength={200}
                        onChange={(e) => setForm((f) => ({ ...f, gallery: f.gallery.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) }))}
                        className={inputCls} />
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => moveGallery(i, -1)} disabled={i === 0} aria-label="Move up (ऊपर)"><ArrowUp className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => moveGallery(i, 1)} disabled={i === form.gallery.length - 1} aria-label="Move down (नीचे)"><ArrowDown className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-700" onClick={() => setForm((f) => ({ ...f, gallery: f.gallery.filter((_, j) => j !== i) }))} aria-label="Remove (हटाएं)"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card title="Publishing (प्रकाशन)">
            <div className="space-y-4">
              <Field label="Sections (सेक्शन)">
                <select value={form.section_id ?? ""} onChange={(e) => set("section_id", e.target.value ? Number(e.target.value) : null)} className={inputCls}>
                  <option value="">— Choose section (सेक्शन चुनें) —</option>
                  {sectionOptions.map((s) => (
                    <option key={s.id} value={s.id}>{s.parent_id ? `   └ ${s.name}` : s.name}{s.is_active ? "" : " (off)"}</option>
                  ))}
                </select>
              </Field>
              <Toggle label="Breaking news (ब्रेकिंग न्यूज़)" hint="Shown in the red ticker at the top for 2 days" checked={form.is_breaking} onChange={(v) => set("is_breaking", v)} />
              <Toggle label="Featured story (मुख्य खबर)" hint="Shown large at the top of the home page" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
              <Field label="Publish time (प्रकाशन समय)" hint="Empty = now. Pick a future time and the story goes live automatically then.">
                <input type="datetime-local" value={form.published_at} onChange={(e) => set("published_at", e.target.value)} className={inputCls} />
              </Field>
            </div>
          </Card>

          <Card title="Cover photo (मुख्य फोटो)">
            {form.cover_url ? (
              <div className="space-y-3">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.cover_url} alt="" className="aspect-video w-full rounded object-cover bg-gray-100" />
                  <button type="button" onClick={() => set("cover_url", null)} aria-label="Remove photo (फोटो हटाएं)"
                    className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" /></button>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setPicker("cover")}>Change photo (फोटो बदलें)</Button>
                <Field label="Photo description / alt (फोटो का विवरण)" hint="For visually impaired readers and Google">
                  <input value={form.cover_alt} onChange={(e) => set("cover_alt", e.target.value)} maxLength={200} className={inputCls} />
                </Field>
                <Field label="Caption (कैप्शन)">
                  <input value={form.cover_caption} onChange={(e) => set("cover_caption", e.target.value)} maxLength={300} className={inputCls} />
                </Field>
              </div>
            ) : (
              <button type="button" onClick={() => setPicker("cover")}
                className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded border-2 border-dashed border-gray-300 text-gray-500 hover:border-gray-900 hover:text-gray-900">
                <ImagePlus className="h-7 w-7" /> <span className="text-sm font-semibold">Choose / upload photo (फोटो चुनें / अपलोड करें)</span>
              </button>
            )}
          </Card>

          <Card title="Video (वीडियो)">
            <div className="space-y-4">
              <Field label="YouTube link (YouTube लिंक)" hint="The video appears at the top of the story">
                <input value={form.youtube} onChange={(e) => set("youtube", e.target.value)} placeholder="https://youtu.be/…" className={inputCls} />
              </Field>
              {form.youtube && !ytId && <p className="text-xs text-red-700">Invalid link. (लिंक सही नहीं है)</p>}
              {ytId && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ytThumb(ytId)} alt="" className="aspect-video w-full rounded object-cover" />
              )}
              <div>
                <span className="mb-1 block text-sm font-semibold text-gray-800">Or your own video (या अपना वीडियो)</span>
                {form.video_url ? (
                  <div className="space-y-2">
                    <video src={form.video_url} controls preload="metadata" className="aspect-video w-full rounded bg-black" />
                    <Button size="sm" variant="danger" onClick={() => set("video_url", null)}>Remove video (वीडियो हटाएं)</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => setPicker("video")}><Film className="h-4 w-4" /> Choose video (वीडियो चुनें)</Button>
                )}
              </div>
            </div>
          </Card>

          <Card title="Other details (अन्य जानकारी)">
            <div className="space-y-4">
              <Field label="Location (स्थान)" hint="e.g. लखनऊ, हज़रतगंज">
                <input value={form.location} onChange={(e) => set("location", e.target.value)} maxLength={80} className={inputCls} />
              </Field>
              <Field label="Tags (टैग)" hint="Separate with commas: बारिश, नगर निगम">
                <input value={form.tags} onChange={(e) => set("tags", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Reporter name (रिपोर्टर का नाम)">
                <input value={form.author_name} onChange={(e) => set("author_name", e.target.value)} maxLength={80} className={inputCls} />
              </Field>
              <Field label="URL (slug)" hint={id ? "Changing this breaks the old link." : "Leave empty — generated from the headline."}>
                <input value={form.slug} onChange={(e) => set("slug", e.target.value)} maxLength={120} placeholder="lucknow-barish-jalbhrav" className={inputCls} />
              </Field>
            </div>
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <p className="hidden flex-1 truncate text-sm text-red-700 sm:block">{error}</p>
          <span className="flex-1 sm:hidden" />
          {canDelete && id && (
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("This story will be permanently deleted. Are you sure? (खबर हमेशा के लिए मिट जाएगी)")) return;
                start(async () => {
                  const r = await deleteArticle(id);
                  if (!r.ok) return toast(r.error, "error");
                  setSaved(JSON.stringify(form)); // nothing left to warn about
                  toast("Story deleted (खबर मिटा दी गई)");
                  router.push("/admin/articles");
                });
              }}
            >
              Delete (मिटाएं)
            </Button>
          )}
          <Button variant="secondary" loading={pending} onClick={() => save("draft")}>
            {status === "published" && id ? "Move to draft (ड्राफ्ट बनाएं)" : "Save draft (ड्राफ्ट सेव करें)"}
          </Button>
          <Button loading={pending} onClick={() => save("published")}>
            {status === "published" && id ? "Update (अपडेट करें)" : scheduled ? "Schedule (शेड्यूल करें)" : "Publish (प्रकाशित करें)"}
          </Button>
        </div>
      </div>

      <MediaPicker
        open={picker !== null}
        kind={picker === "video" ? "video" : "image"}
        multiple={picker === "gallery"}
        onClose={() => setPicker(null)}
        onSelect={(items) => {
          if (picker === "cover") set("cover_url", items[0]?.url ?? null);
          else if (picker === "video") set("video_url", items[0]?.url ?? null);
          else if (picker === "gallery") setForm((f) => ({ ...f, gallery: [...f.gallery, ...items.map((i) => ({ url: i.url, caption: "" }))].slice(0, 40) }));
        }}
      />
    </div>
  );
}
