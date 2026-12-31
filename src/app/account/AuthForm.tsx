"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ReactNode } from "react";
import type { BuyerActionState } from "@/lib/buyer-auth-actions";
import { ToastFeedback } from "@/components/Toast";
import { PageIcon } from "@/components/page";
import { PasswordInput } from "@/components/PasswordInput";
import { Button, Field as FormField, Input, LinkButton } from "@/components/ui";

type Action = (state: BuyerActionState, form: FormData) => Promise<BuyerActionState>;
type Field = { name: string; label: ReactNode; hint?: string; type?: string; autoComplete?: string; required?: boolean; defaultValue?: string; minLength?: number; placeholder?: string };

export function AuthForm({ action, fields, hidden, submit, secondaryAction, footer, success, social }: { action: Action; fields: Field[]; hidden?: Record<string, string>; submit: string; /** Tautan kecil di atas tombol kirim, contohnya "Lupa kata sandi?" */ secondaryAction?: { href: string; label: string }; footer?: { href: string; label: string; text?: string }; success?: { title: string; copy: string }; social?: ReactNode }) {
  const [state, formAction, pending] = useActionState(action, undefined);

  if (state?.message && success) return (
    <div role="status" className="space-y-4">
      <ToastFeedback success={state.message} />
      <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700"><PageIcon name="mail" /></span>
        <div>
          <h2 className="text-base font-extrabold text-sand-900">{success.title}</h2>
          <p className="mt-1 text-sm leading-6 text-sand-700">{success.copy}</p>
        </div>
      </div>
      <p className="text-sm leading-6 text-sand-500">Belum masuk dalam beberapa menit? Periksa folder Spam atau Promosi.</p>
      <LinkButton href="/account/login" variant="secondary" className="min-h-11 w-full">Sudah aktivasi? Masuk</LinkButton>
    </div>
  );

  return (
    <>
      <form action={formAction} className="space-y-4">
        {hidden && Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <ToastFeedback error={state?.error} success={state?.message} />
        {fields.map((field) => {
          if (field.type === "checkbox") return (
            <label key={field.name} className="flex cursor-pointer gap-3 text-sm leading-6 text-sand-700">
              <input name={field.name} type="checkbox" required={field.required ?? false} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
              <span>{field.label}</span>
            </label>
          );
          const props = { name: field.name, autoComplete: field.autoComplete, defaultValue: field.defaultValue, required: field.required ?? true, minLength: field.minLength, placeholder: field.placeholder };
          return (
            <FormField key={field.name} label={field.label} hint={field.hint}>
              {field.type === "password" ? <PasswordInput {...props} /> : <Input {...props} type={field.type ?? "text"} className="min-h-11" />}
            </FormField>
          );
        })}
        {secondaryAction && <p className="-mt-1 text-right text-sm"><Link className="font-bold text-brand-700 hover:underline" href={secondaryAction.href}>{secondaryAction.label}</Link></p>}
        <Button loading={pending} className="min-h-12 w-full text-base">{pending ? "Memproses…" : submit}</Button>
      </form>
      {social}
      {footer && <p className="mt-6 border-t border-sand-100 pt-5 text-center text-sm text-sand-600">{footer.text && <>{footer.text} </>}<Link className="font-bold text-brand-700 hover:underline" href={footer.href}>{footer.label}</Link></p>}
    </>
  );
}
