"use client";

import { useState } from "react";
import { createStaff, removeStaff, updateStaffRole } from "@/app/actions/admin";
import type { StaffRole } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Badge, Button, Card, Field, inputCls, useAction } from "@/components/admin/ui";

export type Member = { userId: string; name: string; email: string; role: StaffRole; createdAt: string };

export function TeamManager({ members, selfId, canCreate }: { members: Member[]; selfId: string; canCreate: boolean }) {
  const { pending, run } = useAction();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: "editor" as StaffRole });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <Card title={`Members (मेंबर) — ${members.length}`}>
        <ul className="-my-2 divide-y divide-gray-100">
          {members.map((m) => {
            const self = m.userId === selfId;
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold">{m.name || "—"}</span>
                    {self && <Badge tone="blue">You (आप)</Badge>}
                  </div>
                  <div className="truncate text-xs text-gray-500">{m.email} · since {formatDate(m.createdAt)}</div>
                </div>
                <select value={m.role} disabled={self || pending} aria-label="Role (रोल)"
                  onChange={(e) => run(() => updateStaffRole(m.userId, e.target.value as StaffRole), { success: "Role changed (रोल बदल गया)" })}
                  className={`${inputCls} w-auto`}>
                  <option value="editor">Editor (एडिटर)</option>
                  <option value="admin">Admin (एडमिन)</option>
                </select>
                {!self && (
                  <Button size="sm" variant="danger" disabled={pending}
                    onClick={() => run(() => removeStaff(m.userId), { confirm: `Remove ${m.name || m.email} from the team? Their login stops working immediately. (टीम से हटाएं?)`, success: "Member removed (मेंबर हटा दिया)" })}>
                    Remove (हटाएं)
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Add new member (नया मेंबर जोड़ें)">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => createStaff(form), { onDone: () => setForm({ full_name: "", email: "", password: "", role: "editor" }) });
          }}
        >
          <Field label="Name (नाम)">
            <input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required maxLength={80} className={inputCls} />
          </Field>
          <Field label="Email (ईमेल)">
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required autoComplete="off" className={inputCls} />
          </Field>
          <Field label="Password (पासवर्ड)" hint="At least 10 characters. Share it with the member; they can change it later in Settings.">
            <input type="text" value={form.password} onChange={(e) => set("password", e.target.value)} required minLength={10} maxLength={72} autoComplete="new-password" className={inputCls} />
          </Field>
          <Field label="Role (रोल)">
            <select value={form.role} onChange={(e) => set("role", e.target.value as StaffRole)} className={inputCls}>
              <option value="editor">Editor (एडिटर)</option>
              <option value="admin">Admin (एडमिन)</option>
            </select>
          </Field>
          <Button type="submit" loading={pending} disabled={!canCreate}>Add (जोड़ें)</Button>
        </form>
      </Card>
    </div>
  );
}
