"use client";

import { startTransition, useActionState } from "react";
import { FileUploadField } from "@/components/FileUploadField";
import { ToastFeedback } from "@/components/Toast";
import { Icon } from "@/components/revamp/IconSprite";
import { applySellerAction } from "./actions";

export function SellerApplicationForm() {
  const [state, action, pending] = useActionState(applySellerAction, undefined);
  // onSubmit, bukan action: isian dan KTP tidak hilang saat pengajuan ditolak server.
  return <form
    key={state?.success ? "terkirim" : "isi"}
    onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    }}
    className="mt-6 grid gap-4 rounded-2xl border border-sand-200 bg-white p-5 shadow-sm sm:grid-cols-2">
    <label className="text-sm font-bold text-sand-700">Nama bisnis<input name="businessName" required minLength={2} maxLength={160} className="mt-1 min-h-11 w-full rounded-xl border border-sand-300 px-3" /></label>
    <label className="text-sm font-bold text-sand-700">Email bisnis<input name="contactEmail" required type="email" className="mt-1 min-h-11 w-full rounded-xl border border-sand-300 px-3" /></label>
    <label className="text-sm font-bold text-sand-700">Nomor kontak<input name="contactPhone" required minLength={6} maxLength={40} className="mt-1 min-h-11 w-full rounded-xl border border-sand-300 px-3" /></label>
    <label className="text-sm font-bold text-sand-700">URL logo (opsional)<input name="logoUrl" type="url" className="mt-1 min-h-11 w-full rounded-xl border border-sand-300 px-3" /></label>
    <label className="text-sm font-bold text-sand-700 sm:col-span-2">Deskripsi bisnis<textarea name="description" required minLength={20} maxLength={3000} rows={5} className="mt-1 w-full rounded-xl border border-sand-300 px-3 py-2" /></label>
    <div className="sm:col-span-2">
      <FileUploadField name="ktp" label="KTP penanggung jawab" hint="JPG, PNG, WEBP, atau PDF (maks 4MB). Hanya dibuka Admin untuk memeriksa identitas, dan dihapus jika pengajuan ditolak." required />
    </div>
    <ToastFeedback error={state?.error} success={state?.success} />
    <button disabled={pending} type="submit" className="btn btn--primary btn--block sm:col-span-2 disabled:opacity-60">
      <span>{pending ? "Mengirim…" : "Kirim pengajuan Seller"}</span>
      <span className="btn__icon"><Icon name="arrow" /></span>
    </button>
  </form>;
}
