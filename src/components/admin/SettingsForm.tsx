"use client";

import { useActionState, useState } from "react";
import { changePassword, saveSettings } from "@/app/actions/admin";
import type { SiteSettings } from "@/lib/types";
import { Button, Card, Field, inputCls, useAction } from "@/components/admin/ui";

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [s, setS] = useState(initial);
  const [ticker, setTicker] = useState(initial.tickerFallback.join("\n"));
  const { pending, run } = useAction();
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const text = (k: Exclude<keyof SiteSettings, "tickerFallback">, label: string, hint?: string, type = "text") => (
    <Field label={label} hint={hint}>
      <input type={type} value={s[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} />
    </Field>
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSettings({ ...s, tickerFallback: ticker.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 10) }));
      }}
    >
      <Card title="Contact (संपर्क)">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("phone", "Phone number (फ़ोन नंबर)", "Shown in the header and footer")}
          {text("whatsapp", "WhatsApp number (WhatsApp नंबर)", "With country code, digits only: 917007549250")}
          {text("email", "Email (ईमेल)", undefined, "email")}
          {text("address", "Address (पता)")}
          {text("tagline", "Tagline (टैगलाइन)")}
        </div>
      </Card>
      <Card title="Ticker text when there is no breaking news (ब्रेकिंग पट्टी)">
        <Field label="Messages (संदेश)" hint="One message per line. Max 10.">
          <textarea value={ticker} onChange={(e) => setTicker(e.target.value)} rows={3} className={inputCls} />
        </Field>
      </Card>
      <Card title="Social media (सोशल मीडिया)">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("facebook", "Facebook page", undefined, "url")}
          {text("youtube", "YouTube channel", undefined, "url")}
          {text("instagram", "Instagram", undefined, "url")}
          {text("x", "X (Twitter)", undefined, "url")}
        </div>
      </Card>
      <Card title="Legal / editorial (कानूनी / संपादकीय)">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("editorName", "Editor's name (संपादक का नाम)")}
          {text("registration", "Registration / RNI / Udyam number (पंजीकरण)")}
          {text("grievanceOfficer", "Grievance officer (शिकायत अधिकारी)", "Required under the IT Rules 2021")}
          {text("grievanceEmail", "Grievance email (शिकायत ईमेल)", undefined, "email")}
        </div>
      </Card>
      <Button type="submit" loading={pending}>Save settings (सेटिंग्स सेव करें)</Button>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <Card title="Change password (पासवर्ड बदलें)">
      <form action={action} className="max-w-sm space-y-4">
        <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
        <Field label="New password (नया पासवर्ड)" hint="At least 10 characters">
          <input type="password" name="password" required minLength={10} autoComplete="new-password" className={inputCls} />
        </Field>
        {state && <p role="status" className={state.ok ? "text-sm text-green-700" : "text-sm text-red-700"}>{state.message}</p>}
        <Button type="submit" loading={pending}>Change password (पासवर्ड बदलें)</Button>
      </form>
    </Card>
  );
}
