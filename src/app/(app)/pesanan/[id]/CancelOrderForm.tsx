"use client";

import { useState } from "react";
import { Button, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { cancelOrder } from "../actions";

export function CancelOrderForm({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const action = cancelOrder.bind(null, orderId);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-10 w-full rounded-full text-sm font-bold text-rose-700 transition hover:bg-rose-50">
        Batalkan pesanan ini
      </button>
    );
  }

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-rose-200 bg-white p-4 sm:p-5">
      <label className="block text-sm font-bold text-sand-900">Alasan pembatalan
        <Textarea name="alasanBatal" rows={2} required placeholder="Contoh: pembeli tidak melunasi" className="mt-1.5 font-normal" />
      </label>
      <div className="flex gap-2">
        <Button variant="secondary" type="button" onClick={() => setOpen(false)} className="flex-1">Kembali</Button>
        <SubmitButton variant="danger" loadingText="Membatalkan…" className="flex-1">Batalkan pesanan</SubmitButton>
      </div>
    </form>
  );
}
