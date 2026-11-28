"use client";

import { useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteAd, saveAd, type AdInput } from "@/app/actions/admin";
import type { Ad } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Badge, Button, Card, Field, Toggle, fromLocalInput, inputCls, toLocalInput, useAction } from "@/components/admin/ui";

const PLACEMENTS: Record<Ad["placement"], { label: string; size: string }> = {
  header: { label: "Top header (सबसे ऊपर)", size: "970×90 or 728×90" },
  home_middle: { label: "Home page middle (होम पेज बीच में)", size: "970×250" },
  sidebar: { label: "Sidebar (साइडबार)", size: "300×250 or 300×600" },
  article: { label: "Inside article (खबर के अंदर)", size: "728×90 or 300×250" },
};

type Draft = { id?: number; title: string; image_url: string; link_url: string; placement: Ad["placement"]; is_active: boolean; starts_at: string; ends_at: string; sort_order: number };

const blank = (): Draft => ({ title: "", image_url: "", link_url: "", placement: "sidebar", is_active: true, starts_at: "", ends_at: "", sort_order: 0 });

function live(a: Ad) {
  const now = Date.now();
  if (!a.is_active) return { tone: "gray" as const, label: "Off (बंद)" };
  if (a.starts_at && new Date(a.starts_at).getTime() > now) return { tone: "blue" as const, label: "Upcoming (आने वाला)" };
  if (a.ends_at && new Date(a.ends_at).getTime() <= now) return { tone: "amber" as const, label: "Ended (समाप्त)" };
  return { tone: "green" as const, label: "Running (चल रहा)" };
}

export function AdsManager({ ads }: { ads: Ad[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { pending, run } = useAction();

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Card title={`All ads (सभी विज्ञापन) — ${ads.length}`} actions={<Button size="sm" onClick={() => setDraft(blank())}><Plus className="h-4 w-4" /> New ad (नया विज्ञापन)</Button>}>
        {ads.length === 0 ? (
          <p className="text-sm text-gray-500">No ads yet. (कोई विज्ञापन नहीं)</p>
        ) : (
          <ul className="-my-2 divide-y divide-gray-100">
            {ads.map((a) => {
              const st = live(a);
              return (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.image_url} alt="" className="h-14 w-24 shrink-0 rounded object-contain bg-gray-100" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{a.title}</span>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                    <div className="text-xs text-gray-500">
                      {PLACEMENTS[a.placement].label} · Order (क्रम) {a.sort_order}
                      {a.ends_at && ` · until ${formatDate(a.ends_at)}`}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" aria-label="Edit (एडिट)" onClick={() => setDraft({
                    id: a.id, title: a.title, image_url: a.image_url, link_url: a.link_url, placement: a.placement, is_active: a.is_active,
                    starts_at: toLocalInput(a.starts_at), ends_at: toLocalInput(a.ends_at), sort_order: a.sort_order,
                  })}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-red-700" aria-label="Delete (मिटाएं)" disabled={pending}
                    onClick={() => run(() => deleteAd(a.id), { confirm: `Delete ad "${a.title}"? (विज्ञापन मिटाएं?)`, success: "Ad deleted (विज्ञापन मिटा दिया)" })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <div className="lg:sticky lg:top-6 lg:self-start">
        {draft ? (
          <AdForm key={draft.id ?? "new"} draft={draft} onDone={() => setDraft(null)} />
        ) : (
          <Card><p className="text-sm text-gray-500">Press ✎ to edit an ad, or create a new one. (एडिट करने के लिए ✎ दबाएं)</p></Card>
        )}
      </div>
    </div>
  );
}

function AdForm({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const [d, setD] = useState(draft);
  const [picker, setPicker] = useState(false);
  const { pending, run } = useAction();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = () => {
    const input: AdInput = {
      id: d.id, title: d.title, image_url: d.image_url, link_url: d.link_url.trim(), placement: d.placement, is_active: d.is_active,
      starts_at: fromLocalInput(d.starts_at), ends_at: fromLocalInput(d.ends_at), sort_order: d.sort_order,
    };
    run(() => saveAd(input), { onDone });
  };

  return (
    <Card title={d.id ? "Edit ad (विज्ञापन एडिट करें)" : "New ad (नया विज्ञापन)"}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Name (नाम)" hint="Only for your reference, e.g. Sharma Jewellers – Diwali">
          <input value={d.title} onChange={(e) => set("title", e.target.value)} required maxLength={120} className={inputCls} />
        </Field>
        <Field label="Placement (जगह)" hint={`Suggested size: ${PLACEMENTS[d.placement].size}`}>
          <select value={d.placement} onChange={(e) => set("placement", e.target.value as Ad["placement"])} className={inputCls}>
            {Object.entries(PLACEMENTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </Field>
        <div>
          <span className="mb-1 block text-sm font-semibold text-gray-800">Ad image (विज्ञापन फोटो)</span>
          {d.image_url ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.image_url} alt="" className="max-h-48 w-full rounded object-contain bg-gray-100" />
              <Button type="button" size="sm" variant="secondary" onClick={() => setPicker(true)}>Change photo (फोटो बदलें)</Button>
            </div>
          ) : (
            <Button type="button" variant="secondary" onClick={() => setPicker(true)}><ImagePlus className="h-4 w-4" /> Choose photo (फोटो चुनें)</Button>
          )}
        </div>
        <Field label="Click-through link (क्लिक करने पर लिंक)" hint="Website or WhatsApp link (https://wa.me/91…). Optional.">
          <input type="url" value={d.link_url} onChange={(e) => set("link_url", e.target.value)} placeholder="https://" className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts (शुरू)">
            <input type="datetime-local" value={d.starts_at} onChange={(e) => set("starts_at", e.target.value)} className={inputCls} />
          </Field>
          <Field label="Ends (खत्म)">
            <input type="datetime-local" value={d.ends_at} onChange={(e) => set("ends_at", e.target.value)} className={inputCls} />
          </Field>
        </div>
        <Field label="Order (क्रम)" hint="If several ads share a placement, the lower number shows first">
          <input type="number" min={0} max={9999} value={d.sort_order} onChange={(e) => set("sort_order", Number(e.target.value) || 0)} className={inputCls} />
        </Field>
        <Toggle label="Active (चालू)" checked={d.is_active} onChange={(v) => set("is_active", v)} />
        <div className="flex gap-2 pt-1">
          <Button type="submit" loading={pending} disabled={!d.image_url}>Save (सेव करें)</Button>
          <Button type="button" variant="secondary" onClick={onDone}>Cancel (रद्द करें)</Button>
        </div>
      </form>
      <MediaPicker open={picker} onClose={() => setPicker(false)} onSelect={(items) => set("image_url", items[0]?.url ?? "")} />
    </Card>
  );
}
