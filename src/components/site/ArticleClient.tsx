"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Link2, Play, Share2 } from "lucide-react";
import { FacebookIcon, WhatsAppIcon, XIcon } from "@/components/icons";
import { submitComment, type FormState } from "@/app/actions/public";

/** Counts one view per article per browser session. */
export function ViewBeacon({ id }: { id: number }) {
  useEffect(() => {
    const key = `msa:v:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage blocked — still count */
    }
    fetch(`/api/views/${id}`, { method: "POST", keepalive: true }).catch(() => {});
  }, [id]);
  return null;
}

const noopSubscribe = () => () => {};

export function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noopSubscribe, () => "share" in navigator, () => false);

  const text = `${title} – मानवसेवा अधिकारी`;
  const enc = encodeURIComponent;
  const btn = "inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-sm font-semibold transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a className={`${btn} bg-[#1fa855] text-white hover:brightness-110`} target="_blank" rel="noopener noreferrer"
        href={`https://wa.me/?text=${enc(`${text}\n${url}`)}`}>
        <WhatsAppIcon className="h-4 w-4" /> WhatsApp
      </a>
      <a className={`${btn} bg-[#1877f2] text-white hover:brightness-110`} target="_blank" rel="noopener noreferrer"
        href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} aria-label="Facebook पर शेयर करें">
        <FacebookIcon className="h-4 w-4" /> <span className="hidden sm:inline">Facebook</span>
      </a>
      <a className={`${btn} bg-ink text-white hover:bg-ink-2`} target="_blank" rel="noopener noreferrer"
        href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} aria-label="X पर शेयर करें">
        <XIcon className="h-3.5 w-3.5" />
      </a>
      <button type="button" className={`${btn} border border-rule hover:border-ink`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch { /* ignore */ }
        }}>
        {copied ? <Check className="h-4 w-4 text-green-700" /> : <Link2 className="h-4 w-4" />}
        {copied ? "कॉपी हो गया" : "लिंक"}
      </button>
      {canShare && (
        <button type="button" className={`${btn} border border-rule hover:border-ink sm:hidden`}
          onClick={() => navigator.share({ title, text, url }).catch(() => {})} aria-label="शेयर करें">
          <Share2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Loads the YouTube iframe only after a tap — keeps article pages fast on mobile data. */
export function YouTubeEmbed({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  if (play) {
    return (
      <iframe
        className="w-full aspect-video"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <button type="button" onClick={() => setPlay(true)} className="group relative block w-full aspect-video bg-black" aria-label={`वीडियो चलाएं: ${title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid place-items-center h-16 w-16 rounded-full bg-brand text-white shadow-xl group-hover:scale-110 transition-transform">
          <Play className="h-7 w-7 fill-current ml-1" />
        </span>
      </span>
    </button>
  );
}

export function CommentForm({ articleId }: { articleId: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitComment, null);
  const formRef = useRef<HTMLFormElement>(null);
  const tsRef = useRef<HTMLInputElement>(null);
  // React resets uncontrolled forms after each action, so re-stamp the start time.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
    if (tsRef.current) tsRef.current.value = String(Date.now());
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="articleId" value={articleId} />
      <input ref={tsRef} type="hidden" name="ts" defaultValue="0" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div>
        <label htmlFor="c-name" className="block text-sm font-semibold mb-1">आपका नाम</label>
        <input id="c-name" name="name" required minLength={2} maxLength={60}
          className="w-full border border-rule bg-white px-3 py-2.5 focus:border-ink outline-none" />
      </div>
      <div>
        <label htmlFor="c-body" className="block text-sm font-semibold mb-1">आपकी राय</label>
        <textarea id="c-body" name="body" required minLength={2} maxLength={1000} rows={4}
          className="w-full border border-rule bg-white px-3 py-2.5 focus:border-ink outline-none" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="bg-ink text-white px-5 py-2.5 font-semibold hover:bg-brand disabled:opacity-60">
          {pending ? "भेजा जा रहा है…" : "कमेंट भेजें"}
        </button>
        <span className="text-xs text-muted">कमेंट मॉडरेशन के बाद प्रकाशित होते हैं।</span>
      </div>
      {state && (
        <p role="status" className={state.ok ? "text-green-800 text-sm" : "text-brand text-sm"}>{state.message}</p>
      )}
    </form>
  );
}
