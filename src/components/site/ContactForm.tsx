"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitContact, type FormState } from "@/app/actions/public";

const field = "w-full border border-rule bg-paper px-3 py-2.5 outline-none focus:border-ink";

export function ContactForm({ defaultSubject = "खबर भेजनी है" }: { defaultSubject?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitContact, null);
  const ref = useRef<HTMLFormElement>(null);
  const tsRef = useRef<HTMLInputElement>(null);
  // React resets uncontrolled forms after each action, so re-stamp the start time.
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
    if (tsRef.current) tsRef.current.value = String(Date.now());
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <input ref={tsRef} type="hidden" name="ts" defaultValue="0" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="block text-sm font-semibold mb-1">नाम *</span>
          <input name="name" required minLength={2} maxLength={80} className={field} autoComplete="name" />
        </label>
        <label className="block">
          <span className="block text-sm font-semibold mb-1">मोबाइल नंबर *</span>
          <input name="phone" required type="tel" inputMode="tel" pattern="[0-9+\- ]{10,15}" className={field} autoComplete="tel" />
        </label>
      </div>
      <label className="block">
        <span className="block text-sm font-semibold mb-1">ईमेल (वैकल्पिक)</span>
        <input name="email" type="email" className={field} autoComplete="email" />
      </label>
      <label className="block">
        <span className="block text-sm font-semibold mb-1">विषय</span>
        <select name="subject" defaultValue={defaultSubject} className={field}>
          <option>खबर भेजनी है</option>
          <option>विज्ञापन देना है</option>
          <option>प्रेस विज्ञप्ति</option>
          <option>शिकायत / सुधार</option>
          <option>अन्य</option>
        </select>
      </label>
      <label className="block">
        <span className="block text-sm font-semibold mb-1">संदेश *</span>
        <textarea name="body" required minLength={5} maxLength={3000} rows={5} className={field} />
      </label>
      <button disabled={pending} className="w-full sm:w-auto bg-brand text-white px-8 py-3 font-semibold hover:bg-brand-dark disabled:opacity-60">
        {pending ? "भेजा जा रहा है…" : "संदेश भेजें"}
      </button>
      {state && (
        <p role="status" className={state.ok ? "text-green-800" : "text-brand"}>{state.message}</p>
      )}
    </form>
  );
}
