"use client";

import { startTransition, useActionState, useState } from "react";
import { Field, FormError, Textarea } from "@/components/ui";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { useToast } from "@/components/Toast";
import { approveSeller, openSellerIdentity, type SellerApprovalState } from "../../management-actions";

/** Tautan diminta saat dibuka, bukan saat halaman dimuat, supaya audit hanya mencatat pembukaan yang nyata. */
export function IdentityButton({ sellerId }: { sellerId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function open() {
    setBusy(true);
    const result = await openSellerIdentity(sellerId);
    setBusy(false);
    if (result.url) setUrl(result.url);
    else toast.error(result.error ?? "KTP tidak dapat dibuka.");
  }

  const isPdf = url ? /\.pdf(\?|$)/i.test(url) : false;
  return (
    <>
      <button type="button" onClick={open} disabled={busy} className="min-h-11 rounded-full border border-sand-300 px-4 text-sm font-bold text-sand-800 hover:bg-sand-50 disabled:opacity-50">{busy ? "Membuka…" : "Lihat KTP"}</button>
      {url && isPdf && <a href={url} target="_blank" rel="noreferrer" className="ml-3 text-sm font-bold text-brand-700 underline">Buka PDF KTP</a>}
      {url && !isPdf && <ImagePreviewModal images={[url]} title="KTP pemohon" onClose={() => setUrl(null)} />}
    </>
  );
}

export function SellerApprovalForm({ sellerId, hasIdentity }: { sellerId: string; hasIdentity: boolean }) {
  const [state, action, pending] = useActionState<SellerApprovalState, FormData>(approveSeller.bind(null, sellerId), undefined);
  const checks: [string, string][] = [
    ["identityChecked", hasIdentity ? "KTP sesuai dengan pemohon" : "Identitas pemohon sudah diperiksa dengan cara lain"],
    ["businessChecked", "Deskripsi sesuai dengan bisnis yang berjalan"],
    ["whatsappChecked", "Nomor WhatsApp sudah dihubungi dan aktif"],
  ];
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-3"
    >
      <FormError message={state?.error} />
      {!hasIdentity && <p className="rounded-xl bg-sun-50 px-4 py-3 text-sm text-sand-900">Pengajuan ini dikirim sebelum KTP diwajibkan. Tulis di catatan bagaimana identitasnya diperiksa.</p>}
      <fieldset className="space-y-1">
        <legend className="mb-1 text-sm font-bold text-sand-800">Pemeriksaan sebelum disetujui</legend>
        {checks.map(([name, label]) => (
          <label key={name} className="flex min-h-11 items-center gap-3 text-sm text-sand-800">
            <input type="checkbox" name={name} required className="h-5 w-5 shrink-0 accent-brand-600" />{label}
          </label>
        ))}
      </fieldset>
      <Field label={hasIdentity ? "Catatan pemeriksaan (opsional)" : "Catatan pemeriksaan"} required={!hasIdentity}>
        <Textarea name="note" rows={2} maxLength={1000} required={!hasIdentity} placeholder="Contoh: sudah video call, toko Instagram aktif" />
      </Field>
      <button disabled={pending} className="min-h-11 rounded-full bg-brand-600 px-4 text-sm font-bold text-white disabled:opacity-60">{pending ? "Menyimpan…" : "Setujui dan kirim aktivasi"}</button>
    </form>
  );
}
