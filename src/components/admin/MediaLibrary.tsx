"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Copy, Film, Trash2 } from "lucide-react";
import { deleteMedia } from "@/app/actions/admin";
import { formatDate } from "@/lib/format";
import { UploadZone, formatBytes } from "@/components/admin/MediaPicker";
import { useAction, useToast } from "@/components/admin/ui";

export type MediaRow = { id: number; url: string; path: string; kind: "image" | "video"; mime: string; size_bytes: number; created_at: string };

export function MediaLibrary({ rows, kind }: { rows: MediaRow[]; kind: "" | "image" | "video" }) {
  const router = useRouter();
  const toast = useToast();
  const { pending, run } = useAction();

  const tabs = [
    { v: "", label: "All (सभी)" },
    { v: "image", label: "Photos (फोटो)" },
    { v: "video", label: "Video (वीडियो)" },
  ];

  return (
    <div className="space-y-5">
      <UploadZone kind="any" multiple onUploaded={() => router.refresh()} />

      <div className="flex gap-2">
        {tabs.map((t) => (
          <Link key={t.v} href={t.v ? `/admin/media?kind=${t.v}` : "/admin/media"}
            className={clsx("rounded-md border px-3 py-1.5 text-sm font-semibold", kind === t.v ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white hover:border-gray-900")}>
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">No files. (कोई फ़ाइल नहीं)</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {rows.map((r) => (
            <li key={r.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
              <a href={r.url} target="_blank" rel="noopener" className="block aspect-square bg-gray-100">
                {r.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center bg-gray-900 text-white"><Film className="h-8 w-8" /></span>
                )}
              </a>
              <div className="flex items-center gap-1 p-2">
                <div className="min-w-0 flex-1 text-xs text-gray-500">
                  <div>{formatBytes(r.size_bytes)}</div>
                  <div className="truncate">{formatDate(r.created_at)}</div>
                </div>
                <button type="button" title="Copy link (लिंक कॉपी करें)" aria-label="Copy link (लिंक कॉपी करें)"
                  onClick={async () => { await navigator.clipboard.writeText(r.url); toast("Link copied (लिंक कॉपी हुआ)"); }}
                  className="grid h-8 w-8 place-items-center rounded text-gray-600 hover:bg-gray-100"><Copy className="h-4 w-4" /></button>
                <button type="button" title="Delete (मिटाएं)" aria-label="Delete (मिटाएं)" disabled={pending}
                  onClick={() => run(() => deleteMedia(r.id), { confirm: "Delete this file? It will disappear from any story using it. (फ़ाइल मिटाएं?)", success: "File deleted (फ़ाइल मिटा दी गई)" })}
                  className="grid h-8 w-8 place-items-center rounded text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
