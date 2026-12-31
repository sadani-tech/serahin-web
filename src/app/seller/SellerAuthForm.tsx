"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ToastFeedback } from "@/components/Toast";
import { PasswordInput } from "@/components/PasswordInput";
import { Button, Field, Input } from "@/components/ui";
import { activateSellerAction, forgotPasswordSellerAction, resetPasswordSellerAction, sellerLoginAction } from "./actions";

const ACTIONS = {
  login: sellerLoginAction,
  activate: activateSellerAction,
  forgot: forgotPasswordSellerAction,
  reset: resetPasswordSellerAction,
} as const;

const SUBMIT_LABEL = {
  login: "Masuk",
  activate: "Aktifkan akun Seller",
  forgot: "Kirim tautan",
  reset: "Simpan kata sandi baru",
} as const;

export function SellerAuthForm({ mode, token = "" }: { mode: "login" | "activate" | "forgot" | "reset"; token?: string }) {
  const [state, action, pending] = useActionState(ACTIONS[mode], undefined);
  const newPassword = mode === "activate" || mode === "reset";

  return (
    <form action={action} className="space-y-4">
      {newPassword && <input type="hidden" name="token" value={token} />}
      {!newPassword && <Field label="Email"><Input name="email" type="email" required autoComplete="email" className="min-h-11" /></Field>}
      {mode !== "forgot" && (
        <Field label={newPassword ? "Kata sandi baru" : "Kata sandi"} hint={newPassword ? "Minimal 10 karakter." : undefined}>
          <PasswordInput name="password" required minLength={newPassword ? 10 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </Field>
      )}
      {newPassword && <Field label="Ulangi kata sandi"><PasswordInput name="confirmPassword" required minLength={10} autoComplete="new-password" /></Field>}
      {mode === "login" && <p className="-mt-1 text-right text-sm"><Link href="/seller/forgot-password" className="font-bold text-brand-700 hover:underline">Lupa kata sandi?</Link></p>}
      <ToastFeedback error={state?.error} success={state?.success} />
      {newPassword && !token && <p className="text-sm font-semibold text-rose-700">Tautan ini tidak lengkap. Buka lagi dari email yang Anda terima.</p>}
      <Button loading={pending} disabled={newPassword && !token} className="min-h-12 w-full text-base">{pending ? "Memproses…" : SUBMIT_LABEL[mode]}</Button>
    </form>
  );
}
