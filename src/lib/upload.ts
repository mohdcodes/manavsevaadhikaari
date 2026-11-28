"use client";

import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET, SUPABASE_URL } from "@/lib/env";

export type UploadedMedia = { id?: number; url: string; path: string; kind: "image" | "video"; mime: string; size: number };

const TUS_THRESHOLD = 6 * 1024 * 1024; // Supabase: use resumable uploads above ~6MB
const MAX_IMAGE_EDGE = 1920;

/** Phone photos are often 5–12MB. Re-encode to WebP ≤1920px before upload. */
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size < 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

function objectPath(file: File) {
  const d = new Date();
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
}

export async function uploadMedia(original: File, onProgress?: (pct: number) => void): Promise<UploadedMedia> {
  const kind = original.type.startsWith("video/") ? "video" : original.type.startsWith("image/") ? "image" : null;
  if (!kind) throw new Error("Only photos or videos can be uploaded.");

  const file = kind === "image" ? await compressImage(original) : original;
  const supabase = createClient();
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Session expired, please log in again.");

  const path = objectPath(file);
  onProgress?.(1);

  if (file.size <= TUS_THRESHOLD) {
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    if (error) throw new Error(error.message);
  } else {
    await new Promise<void>((resolve, reject) => {
      const upload = new tus.Upload(file, {
        endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: { authorization: `Bearer ${token}`, "x-upsert": "false" },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        metadata: { bucketName: MEDIA_BUCKET, objectName: path, contentType: file.type, cacheControl: "31536000" },
        chunkSize: 6 * 1024 * 1024, // must be exactly 6MB for Supabase
        onError: (err) => reject(new Error(err.message)),
        onProgress: (sent, total) => onProgress?.(Math.max(1, Math.round((sent / total) * 100))),
        onSuccess: () => resolve(),
      });
      upload.findPreviousUploads().then((prev) => {
        if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
        upload.start();
      });
    });
  }

  const url = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  const { data: userData } = await supabase.auth.getUser();
  const { data: row } = await supabase
    .from("media")
    .insert({ path, url, kind, mime: file.type, size_bytes: file.size, uploaded_by: userData.user?.id })
    .select("id")
    .single();
  onProgress?.(100);
  return { id: (row as { id: number } | null)?.id, url, path, kind, mime: file.type, size: file.size };
}
