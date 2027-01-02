"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { FormSection, MoreFields, Notice, SaveBar } from "@/components/page";
import { ReturnToList } from "@/components/ListReturn";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { ProductOptionsSection, type ProductOptionValues } from "@/components/ProductOptionsSection";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import type { PreorderFormState } from "../../actions";

export type ProductEditorValues = ProductOptionValues & {
  id?: string;
  /** Jumlah Batch PO lain yang memakai produk yang sama. */
  dipakaiBatchLain?: number;
  namaVarian?: string;
  harga?: string | number;
  hpp?: string | number | null;
  hargaReseller?: string | number | null;
  kuotaMaks?: number;
  vendorId?: string | null;
  kategori?: string | null;
  label?: string | null;
  ukuran?: string | null;
  material?: string | null;
  sku?: string | null;
  deskripsi?: string | null;
  dpTipe?: "PERSEN" | "NOMINAL" | null;
  dpPercent?: number | null;
  dpNominal?: string | number | null;
};

/** DP Batch PO — ditampilkan sebagai referensi "ikuti Batch PO" pada form Produk. */
export type CampaignDpDefault = {
  paymentScheme?: "DP_PELUNASAN" | "LUNAS";
  dpTipe?: "PERSEN" | "NOMINAL" | null;
  dpPercent?: number | null;
  dpNominal?: string | number | null;
};

type Vendor = { id: string; nama: string };

function formatDpDefaultLabel(campaignDp?: CampaignDpDefault): string {
  if (!campaignDp || campaignDp.paymentScheme !== "DP_PELUNASAN")
    return "tanpa DP";
  return campaignDp.dpTipe === "NOMINAL"
    ? `Rp${Number(campaignDp.dpNominal ?? 0).toLocaleString("id-ID")} per unit`
    : `${campaignDp.dpPercent ?? 50}% dari harga`;
}

export function ProductEditor({
  action,
  initial,
  vendors,
  campaignId,
  submitLabel,
  campaignDp,
  onSaved,
}: {
  action: (
    prev: PreorderFormState,
    formData: FormData,
  ) => Promise<PreorderFormState>;
  initial?: ProductEditorValues;
  vendors: Vendor[];
  campaignId: string;
  submitLabel: string;
  campaignDp?: CampaignDpDefault;
  /** Diisi bila form berada di jendela: dipanggil setelah tersimpan, tanpa pindah halaman. */
  onSaved?: () => void;
}) {
  const [state, formAction, pending] = useActionState(async (prev: PreorderFormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result?.saved) onSaved?.();
    return result;
  }, undefined);
  const [uploading, setUploading] = useState(0);
  // Data produk yang dipakai bersama hanya diubah dari menu Produk (server juga mengabaikannya di sini).
  const locked = (initial?.dipakaiBatchLain ?? 0) > 0;
  const [dpKustom, setDpKustom] = useState(Boolean(initial?.dpTipe));
  const [dpTipe, setDpTipe] = useState<"PERSEN" | "NOMINAL">(
    initial?.dpTipe ?? "PERSEN",
  );
  const dpEnabled = campaignDp?.paymentScheme === "DP_PELUNASAN";
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-5">
      {onSaved ? <input type="hidden" name="inModal" value="1" /> : <ReturnToList list={`/pre-orders/${campaignId}?tab=produk`} />}
      {state?.error && <FormError message={state.error} />}
      {locked && <Notice>Produk ini juga dipakai di {initial!.dipakaiBatchLain} Batch PO lain. Harga, kuota, label, dan foto produk di sini hanya berlaku untuk Batch PO ini. Nama, kategori, varian, ukuran, dan keterangannya diubah dari <Link href={`/produk/${initial!.id}`} className="font-bold text-brand-700 underline">menu Produk</Link>.</Notice>}
      <FormSection title="Harga dan kuota">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nama produk" required><Input name="namaVarian" defaultValue={initial?.namaVarian} readOnly={locked} required placeholder="Contoh: Hoodie Hitam" /></Field></div>
          <Field label="Harga jual (Rp)" required><CurrencyInput name="harga" defaultValue={initial?.harga ?? ""} required placeholder="150.000" /></Field>
          <Field label="Harga modal (Rp)" hint="Dipakai untuk menghitung laba. Tidak terlihat oleh pembeli.">
            <CurrencyInput name="hpp" defaultValue={initial?.hpp ?? ""} placeholder="Boleh diisi nanti" />
            {initial?.hpp !== undefined && initial?.harga !== undefined && Number(initial.hpp) > Number(initial.harga) && (
              <p className="mt-1 text-xs font-bold text-accent-700">Harga modal lebih tinggi dari harga jual.</p>
            )}
          </Field>
          <Field label="Harga reseller (Rp)" hint="Hanya untuk reseller toko Anda. Kosongkan jika sama dengan harga jual."><CurrencyInput name="hargaReseller" defaultValue={initial?.hargaReseller ?? ""} placeholder="Opsional" /></Field>
          <Field label="Kuota" required><Input name="kuotaMaks" type="number" min={1} defaultValue={initial?.kuotaMaks} required /></Field>
          <Field label="Kategori" required><Input name="kategori" defaultValue={initial?.kategori ?? ""} readOnly={locked} required list="kategori-umum" placeholder="Contoh: Tas" /></Field>
          {vendors.length > 0 && (
            <Field label="Dikerjakan vendor" required={vendors.length > 1}>
              <Select name="vendorId" defaultValue={initial?.vendorId ?? (vendors.length === 1 ? vendors[0].id : "")} required={vendors.length > 1}>
                {vendors.length > 1 && <option value="">Pilih vendor</option>}
                {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.nama}</option>)}
              </Select>
            </Field>
          )}
        </div>
        {dpEnabled && (
          <div className="mt-4 rounded-2xl border border-sand-200 bg-cream-soft p-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input type="checkbox" checked={dpKustom} onChange={(e) => setDpKustom(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
              <span><b className="text-sand-900">DP khusus untuk produk ini</b><span className="block text-sand-500">Tanpa ini, DP mengikuti Batch PO: {formatDpDefaultLabel(campaignDp)}.</span></span>
            </label>
            {dpKustom && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Cara hitung DP"><Select name="dpTipe" value={dpTipe} onChange={(e) => setDpTipe(e.target.value as "PERSEN" | "NOMINAL")}><option value="PERSEN">Persen dari harga</option><option value="NOMINAL">Nominal per unit</option></Select></Field>
                {dpTipe === "NOMINAL"
                  ? <Field label="Besar DP (Rp)"><CurrencyInput name="dpNominal" defaultValue={initial?.dpNominal ?? ""} placeholder="50.000" /></Field>
                  : <Field label="Besar DP (%)"><Input name="dpPercent" type="number" min={1} max={100} defaultValue={initial?.dpPercent ?? ""} placeholder="70" /></Field>}
              </div>
            )}
          </div>
        )}
      </FormSection>

      <ProductOptionsSection initial={initial} campaignId={campaignId} locked={locked} onUploading={(change) => setUploading((count) => count + change)} />

      <MoreFields title="Keterangan tambahan" open={!!(initial?.deskripsi || initial?.material || initial?.ukuran || initial?.sku || initial?.label)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Deskripsi"><Textarea name="deskripsi" defaultValue={initial?.deskripsi ?? ""} readOnly={locked} rows={3} placeholder="Hal khusus tentang produk ini" /></Field></div>
          <Field label="Keterangan ukuran" hint="Untuk produk dengan satu ukuran saja."><Input name="ukuran" defaultValue={initial?.ukuran ?? ""} readOnly={locked} placeholder="Contoh: All Size atau 40 × 25 cm" /></Field>
          <Field label="Bahan"><Input name="material" defaultValue={initial?.material ?? ""} readOnly={locked} placeholder="Contoh: Kanvas" /></Field>
          <Field label="Label di katalog"><Input name="label" defaultValue={initial?.label ?? ""} placeholder="Contoh: Baru" /></Field>
          <Field label="Kode produk (SKU)"><Input name="sku" defaultValue={initial?.sku ?? ""} readOnly={locked} placeholder="Contoh: TAS-001" /></Field>
        </div>
      </MoreFields>

      <datalist id="kategori-umum">{["Baju", "Tas", "Sepatu", "Elektronik", "Lainnya"].map((name) => <option key={name} value={name} />)}</datalist>
      <SaveBar><Button type="submit" disabled={pending || uploading > 0}>{pending ? "Menyimpan…" : uploading > 0 ? "Mengunggah foto…" : submitLabel}</Button></SaveBar>
    </form>
  );
}
