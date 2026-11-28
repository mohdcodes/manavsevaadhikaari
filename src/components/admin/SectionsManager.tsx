"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteSection, saveSection, type SectionInput } from "@/app/actions/admin";
import type { Section } from "@/lib/types";
import { Badge, Button, Card, Field, Toggle, inputCls, useAction } from "@/components/admin/ui";

type Draft = Omit<SectionInput, "id"> & { id?: number };

const blank = (parent_id: number | null = null, color = "#b4141e"): Draft => ({
  name: "", slug: "", description: "", parent_id, color, sort_order: 0, show_in_nav: !parent_id, show_on_home: !parent_id, is_active: true,
});

export function SectionsManager({ sections, usage }: { sections: Section[]; usage: Record<number, number> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { pending, run } = useAction();
  const parents = sections.filter((s) => !s.parent_id);
  const children = (id: number) => sections.filter((s) => s.parent_id === id);

  const edit = (s: Section) =>
    setDraft({
      id: s.id, name: s.name, slug: s.slug, description: s.description, parent_id: s.parent_id, color: s.color,
      sort_order: s.sort_order, show_in_nav: s.show_in_nav, show_on_home: s.show_on_home, is_active: s.is_active,
    });

  const remove = (s: Section) => {
    const kids = children(s.id).length;
    const msg = `Delete "${s.name}"? (मिटाएं?)` + (kids ? ` Its ${kids} sub-type(s) will also be deleted.` : "") + (usage[s.id] ? ` Its ${usage[s.id]} stories will be left without a section.` : "");
    run(() => deleteSection(s.id), { confirm: msg, success: "Section deleted (सेक्शन मिटा दिया)" });
  };

  const row = (s: Section, child = false) => (
    <li key={s.id} className={child ? "flex items-center gap-3 py-2 pl-8" : "flex items-center gap-3 py-3"}>
      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={child ? "font-medium" : "font-bold"}>{s.name}</span>
          <span className="text-xs text-gray-500">/{s.slug}</span>
          {!s.is_active && <Badge tone="red">Off (बंद)</Badge>}
          {!child && s.show_in_nav && <Badge>Menu (मेन्यू)</Badge>}
          {!child && s.show_on_home && <Badge>Home (होम)</Badge>}
        </div>
        <div className="text-xs text-gray-500">{usage[s.id] ?? 0} stories (खबरें) · Order (क्रम) {s.sort_order}</div>
      </div>
      {!child && (
        <Button size="sm" variant="ghost" onClick={() => setDraft(blank(s.id, s.color))} title="Add sub-type (प्रकार जोड़ें)">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Sub-type (प्रकार)</span>
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => edit(s)} aria-label="Edit (एडिट)"><Pencil className="h-4 w-4" /></Button>
      <Button size="sm" variant="ghost" className="text-red-700" disabled={pending} onClick={() => remove(s)} aria-label="Delete (मिटाएं)"><Trash2 className="h-4 w-4" /></Button>
    </li>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card title={`All sections (सभी सेक्शन) — ${parents.length}`} actions={<Button size="sm" onClick={() => setDraft(blank())}><Plus className="h-4 w-4" /> New section (नया सेक्शन)</Button>}>
        {parents.length === 0 ? (
          <p className="text-sm text-gray-500">No sections yet. Create the first one. (कोई सेक्शन नहीं)</p>
        ) : (
          <ul className="-my-3 divide-y divide-gray-100">
            {parents.map((p) => (
              <li key={p.id}>
                <ul>
                  {row(p)}
                  {children(p.id).map((c) => row(c, true))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="lg:sticky lg:top-6 lg:self-start">
        {draft ? (
          <SectionForm key={draft.id ?? `new-${draft.parent_id}`} draft={draft} parents={parents} onDone={() => setDraft(null)} />
        ) : (
          <Card><p className="text-sm text-gray-500">Press ✎ to edit a section, or create a new one. (एडिट करने के लिए ✎ दबाएं)</p></Card>
        )}
      </div>
    </div>
  );
}

function SectionForm({ draft, parents, onDone }: { draft: Draft; parents: Section[]; onDone: () => void }) {
  const [d, setD] = useState<Draft>(draft);
  const { pending, run } = useAction();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  return (
    <Card title={d.id ? "Edit section (सेक्शन एडिट करें)" : d.parent_id ? "New sub-type (नया प्रकार)" : "New section (नया सेक्शन)"}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveSection(d), { onDone });
        }}
      >
        <Field label="Name (नाम)">
          <input value={d.name} onChange={(e) => set("name", e.target.value)} required maxLength={80} className={inputCls} autoFocus />
        </Field>
        <Field label="URL (slug)" hint="In English, e.g. cyber-crime. Leave empty to generate from the name.">
          <input value={d.slug ?? ""} onChange={(e) => set("slug", e.target.value)} maxLength={80} className={inputCls} />
        </Field>
        <Field label="Parent section (किसके अंदर)">
          <select value={d.parent_id ?? ""} onChange={(e) => set("parent_id", e.target.value ? Number(e.target.value) : null)} className={inputCls}>
            <option value="">— Top-level section (मुख्य सेक्शन) —</option>
            {parents.filter((p) => p.id !== d.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Description (विवरण)">
          <textarea value={d.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={2} maxLength={300} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Colour (रंग)">
            <input type="color" value={d.color ?? "#b4141e"} onChange={(e) => set("color", e.target.value)} className="h-10 w-full cursor-pointer rounded-md border border-gray-300 bg-white p-1" />
          </Field>
          <Field label="Order (क्रम)" hint="Lower number shows first">
            <input type="number" min={0} max={9999} value={d.sort_order ?? 0} onChange={(e) => set("sort_order", Number(e.target.value) || 0)} className={inputCls} />
          </Field>
        </div>
        {!d.parent_id && (
          <>
            <Toggle label="Show in menu (मेन्यू में दिखाएं)" checked={d.show_in_nav ?? true} onChange={(v) => set("show_in_nav", v)} />
            <Toggle label="Show on home page (होम पेज पर दिखाएं)" checked={d.show_on_home ?? true} onChange={(v) => set("show_on_home", v)} />
          </>
        )}
        <Toggle label="Active (चालू)" hint="When off, hidden from the website" checked={d.is_active ?? true} onChange={(v) => set("is_active", v)} />
        <div className="flex gap-2 pt-1">
          <Button type="submit" loading={pending}>Save (सेव करें)</Button>
          <Button type="button" variant="secondary" onClick={onDone}>Cancel (रद्द करें)</Button>
        </div>
      </form>
    </Card>
  );
}
