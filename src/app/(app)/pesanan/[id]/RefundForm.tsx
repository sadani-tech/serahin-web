"use client";

import { startTransition, useActionState } from "react";
import { Button, Field, FormError, Textarea } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { formatRupiah } from "@/lib/format";
import { recordRefund, type RefundFormState } from "../actions";

export function RefundForm({ orderId, dibayar }: { orderId: string; dibayar: number }) {
  const [state, action, pending] = useActionState<RefundFormState, FormData>(recordRefund.bind(null, orderId), undefined);
  return (
    // onSubmit, bukan action: isian tidak dikosongkan saat server menolak.
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="mt-3 space-y-3"
    >
      <FormError message={state?.error} />
      <Field label="Dana yang dikembalikan (Rp)" hint={`Maksimal ${formatRupiah(dibayar)}. Tulis 0 jika tidak ada yang dikembalikan.`} required>
        <CurrencyInput name="jumlah" required placeholder="0" aria-label="Dana yang dikembalikan" />
      </Field>
      <Field label="Catatan (opsional)">
        <Textarea name="catatan" rows={2} maxLength={500} placeholder="Mis. transfer BCA 30 Des, DP hangus sebagian" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">{pending ? "Menyimpan…" : "Simpan refund"}</Button>
    </form>
  );
}
