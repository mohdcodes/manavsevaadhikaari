"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Check, Film, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadMedia, type UploadedMedia } from "@/lib/upload";
import { Button, useToast } from "@/components/admin/ui";

type Kind = "image" | "video";
type Row = { id: number; url: string; path: string; kind: Kind; mime: string; size_bytes: number; created_at: string };

const ACCEPT: Record<Kind, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/avif",
  video: "video/mp4,video/webm,video/quicktime",
};

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Upload zone used inline and inside the picker. Handles multiple files sequentially. */
export function UploadZone({ kind, multiple, onUploaded }: { kind: Kind | "any"; multiple?: boolean; onUploaded: (m: UploadedMedia[]) => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ name: string; pct: number } | null>(null);
  const [drag, setDrag] = useState(false);

  const handle = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      const done: UploadedMedia[] = [];
      for (const f of list) {
        try {
          setProgress({ name: f.name, pct: 0 });
          done.push(await uploadMedia(f, (pct) => setProgress({ name: f.name, pct })));
        } catch (e) {
          toast(`${f.name}: ${e instanceof Error ? e.message : "Upload failed (अपलोड नहीं हुआ)"}`, "error");
        }
      }
      setProgress(null);
      if (done.length) {
        toast(`${done.length} file(s) uploaded (अपलोड हो गई)`);
        onUploaded(done);
      }
    },
    [onUploaded, toast],
  );

  const accept = kind === "any" ? `${ACCEPT.image},${ACCEPT.video}` : ACCEPT[kind];

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
      className={clsx("rounded-lg border-2 border-dashed p-6 text-center transition-colors", drag ? "border-[#b4141e] bg-red-50" : "border-gray-300 bg-gray-50")}
    >
      <input ref={input} type="file" accept={accept} multiple={multiple} className="hidden"
        onChange={(e) => { if (e.target.files) handle(e.target.files); e.target.value = ""; }} />
      {progress ? (
        <div className="space-y-2">
          <p className="text-sm font-medium truncate">{progress.name}</p>
          <div className="h-2 w-full overflow-hidden rounded bg-gray-200">
            <div className="h-full bg-[#b4141e] transition-all" style={{ width: `${progress.pct}%` }} />
          </div>
          <p className="text-xs text-gray-500">{progress.pct}% — do not close the page (पेज बंद न करें)</p>
        </div>
      ) : (
        <>
          <Upload className="mx-auto h-8 w-8 text-gray-400" />
          <p className="mt-2 text-sm text-gray-700">Drag files here or (फ़ाइल यहां खींचें या)</p>
          <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => input.current?.click()}>
            {kind === "video" ? "Choose video (वीडियो चुनें)" : kind === "image" ? "Choose photo (फोटो चुनें)" : "Choose file (फ़ाइल चुनें)"}
          </Button>
          <p className="mt-2 text-xs text-gray-500">
            {kind === "video" ? "MP4/WebM. Large files upload in resumable chunks." : "Photos are automatically compressed (WebP, 1920px)."}
          </p>
        </>
      )}
    </div>
  );
}

/** Modal: choose existing media from the library or upload new. */
type PickerProps = {
  onClose: () => void;
  onSelect: (items: { url: string; kind: Kind }[]) => void;
  kind?: Kind;
  multiple?: boolean;
};

export function MediaPicker({ open, ...rest }: PickerProps & { open: boolean }) {
  // Mounting only while open gives every opening fresh selection + library state.
  return open ? <PickerDialog {...rest} /> : null;
}

function PickerDialog({ onClose, onSelect, kind = "image", multiple = false }: PickerProps) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    createClient()
      .from("media")
      .select("*")
      .eq("kind", kind)
      .order("created_at", { ascending: false })
      .limit(120)
      .then(({ data }) => {
        if (live) setRows((data as Row[]) ?? []);
      });
    return () => {
      live = false;
    };
  }, [kind, version]);
  const loading = rows === null;

  const toggle = (url: string) =>
    setSelected((s) => (multiple ? (s.includes(url) ? s.filter((u) => u !== url) : [...s, url]) : [url]));

  const confirm = (urls = selected) => {
    if (!urls.length) return;
    onSelect(urls.map((url) => ({ url, kind })));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
      <button className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="Close (बंद करें)" />
      <div className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-t-xl sm:rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-bold">{kind === "video" ? "Choose video (वीडियो चुनें)" : multiple ? "Choose photos — multiple (फोटो चुनें)" : "Choose photo (फोटो चुनें)"}</h2>
          <button onClick={onClose} className="p-1" aria-label="Close (बंद करें)"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <UploadZone
            kind={kind}
            multiple={multiple}
            onUploaded={(items) => {
              const urls = items.map((i) => i.url);
              if (!multiple) return confirm(urls.slice(0, 1));
              setSelected((s) => [...s, ...urls]);
              setVersion((v) => v + 1);
            }}
          />
          <div>
            <p className="mb-2 text-sm font-semibold text-gray-700">Library (लाइब्रेरी)</p>
            {loading ? (
              <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" /></div>
            ) : !rows || rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">The library is empty. (लाइब्रेरी खाली है)</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {rows.map((r) => {
                  const on = selected.includes(r.url);
                  return (
                    <button key={r.id} type="button" onClick={() => toggle(r.url)} onDoubleClick={() => !multiple && confirm([r.url])}
                      className={clsx("relative aspect-square overflow-hidden rounded-md border-2 bg-gray-100", on ? "border-[#b4141e]" : "border-transparent")}>
                      {r.kind === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center bg-gray-900 text-white">
                          <Film className="h-7 w-7" />
                          <span className="absolute bottom-1 left-1 right-1 truncate text-[10px]">{formatBytes(r.size_bytes)}</span>
                        </span>
                      )}
                      {on && <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-[#b4141e] text-white"><Check className="h-4 w-4" /></span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
          <Button variant="secondary" onClick={onClose}>Cancel (रद्द करें)</Button>
          <Button onClick={() => confirm()} disabled={!selected.length}>
            Select (चुनें) {multiple && selected.length ? `(${selected.length})` : ""}
          </Button>
        </div>
      </div>
    </div>
  );
}
