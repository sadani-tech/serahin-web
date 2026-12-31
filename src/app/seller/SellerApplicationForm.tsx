"use client";

import { startTransition, useActionState } from "react";
import { FileUploadField } from "@/components/FileUploadField";
import { ToastFeedback } from "@/components/Toast";
import { Button, Field, Input, Textarea } from "@/components/ui";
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
    className="grid gap-4 rounded-2xl border border-sand-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-6">
    <Field label="Nama bisnis" required><Input name="businessName" required minLength={2} maxLength={160} className="min-h-11" /></Field>
    <Field label="Nomor WhatsApp" required><Input name="contactPhone" type="tel" autoComplete="tel" required minLength={6} maxLength={40} className="min-h-11" /></Field>
    <div className="sm:col-span-2"><Field label="Email bisnis" required hint="Dipakai untuk masuk dan mengirim hasil pengajuan."><Input name="contactEmail" required type="email" autoComplete="email" className="min-h-11" /></Field></div>
    <div className="sm:col-span-2"><Field label="Ceritakan bisnis Anda" required hint="Contoh: jenis produk, media sosial toko, dan pengalaman membuka pre-order."><Textarea name="description" required minLength={20} maxLength={3000} rows={5} /></Field></div>
    <div className="sm:col-span-2">
      <FileUploadField name="ktp" label="KTP penanggung jawab" hint="Foto (otomatis dikompres) atau PDF maksimal 4 MB. Hanya dibuka Admin untuk memeriksa identitas, dan dihapus jika pengajuan ditolak." required />
    </div>
    <div className="sm:col-span-2"><Field label="Tautan logo (opsional)" hint="Bisa juga ditambahkan nanti dari Profil toko."><Input name="logoUrl" type="url" placeholder="https://" className="min-h-11" /></Field></div>
    <ToastFeedback error={state?.error} success={state?.success} />
    <Button type="submit" loading={pending} className="min-h-12 w-full text-base sm:col-span-2">{pending ? "Mengirim…" : "Kirim pengajuan"}</Button>
  </form>;
}
