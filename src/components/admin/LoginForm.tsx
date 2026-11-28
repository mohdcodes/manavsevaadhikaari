"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/admin";
import { Button, Field, inputCls } from "@/components/admin/ui";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email (ईमेल)">
        <input name="email" type="email" autoComplete="username" required className={inputCls} />
      </Field>
      <Field label="Password (पासवर्ड)">
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </Field>
      {state?.error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <Button type="submit" loading={pending} className="w-full">Log in (लॉगिन)</Button>
    </form>
  );
}
