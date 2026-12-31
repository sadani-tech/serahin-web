"use client";

import { useActionState, useEffect, useRef } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { ToastFeedback } from "@/components/Toast";
import { Button, Card, CardHeader, Field } from "@/components/ui";
import { changePasswordSellerAction } from "./actions";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordSellerAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state?.success]);

  return (
    <Card>
      <CardHeader title="Kata sandi" subtitle="Setelah diganti, perangkat lain harus masuk ulang." />
      <form ref={formRef} action={action} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <div className="sm:col-span-2"><Field label="Kata sandi sekarang" required><PasswordInput name="currentPassword" required autoComplete="current-password" /></Field></div>
        <Field label="Kata sandi baru" required hint="Minimal 10 karakter."><PasswordInput name="newPassword" required minLength={10} autoComplete="new-password" /></Field>
        <Field label="Ulangi kata sandi baru" required><PasswordInput name="confirmPassword" required minLength={10} autoComplete="new-password" /></Field>
        <ToastFeedback error={state?.error} success={state?.success} />
        <div className="sm:col-span-2"><Button loading={pending} className="w-full sm:w-auto">{pending ? "Menyimpan…" : "Simpan kata sandi"}</Button></div>
      </form>
    </Card>
  );
}
