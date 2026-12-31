"use client";

import { useActionState, useState } from "react";
import { Button, Field, FormError, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { requestCancellation } from "./actions";

/** Permintaan batal. Dilipat supaya tidak bersaing dengan tombol bayar. */
export function CancelRequestForm({ orderId, hasPaid }: { orderId: string; hasPaid: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(requestCancellation.bind(null, orderId), undefined);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-10 rounded-full px-3 text-sm font-bold text-rose-700 hover:bg-rose-50">
        Ajukan pembatalan
      </button>
    );
  }
  return (
    <form action={formAction} className="w-full space-y-3 rounded-2xl border border-sand-200 bg-white p-4 text-left shadow-sm sm:p-5">
      {state?.error && <FormError message={state.error} />}
      <div>
        <h2 className="font-extrabold text-sand-900">Ajukan pembatalan</h2>
        <p className="mt-0.5 text-sm text-sand-500">Pesanan dibatalkan setelah Seller menyetujui.{hasPaid && " Uang yang sudah masuk dikembalikan Seller lewat transfer."}</p>
      </div>
      <Field label="Alasan" required>
        <Textarea name="alasan" rows={3} required autoFocus placeholder="Contoh: salah pilih ukuran" />
      </Field>
      <div className="flex flex-wrap gap-2">
        <SubmitButton variant="danger" loadingText="Mengirim…">Kirim permintaan batal</SubmitButton>
        <Button variant="ghost" type="button" onClick={() => setOpen(false)}>Tidak jadi</Button>
      </div>
    </form>
  );
}
