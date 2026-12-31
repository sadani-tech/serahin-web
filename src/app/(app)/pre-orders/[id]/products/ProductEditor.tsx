"use client";

import { useActionState, useState } from "react";
import { FormSection, MoreFields, SaveBar } from "@/components/page";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { VariantColorsInput } from "@/components/VariantColorsInput";
import { VariantImagesInput } from "@/components/VariantImagesInput";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import type { PreorderFormState } from "../../actions";

export type ProductEditorValues = {
  namaVarian?: string;
  harga?: string | number;
  hpp?: string | number | null;
  hargaReseller?: string | number | null;
  kuotaMaks?: number;
  vendorId?: string | null;
  kategori?: string | null;
  label?: string | null;
  ukuran?: string | null;
  ukuranPilihan?: string[];
  material?: string | null;
  sku?: string | null;
  deskripsi?: string | null;
  images?: string[];
  warna?: string[];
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
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [images, setImages] = useState(initial?.images ?? []);
  const [warna, setWarna] = useState(initial?.warna ?? []);
  const [ukuranPilihan, setUkuranPilihan] = useState(initial?.ukuranPilihan ?? []);
  const [dpKustom, setDpKustom] = useState(Boolean(initial?.dpTipe));
  const [dpTipe, setDpTipe] = useState<"PERSEN" | "NOMINAL">(
    initial?.dpTipe ?? "PERSEN",
  );
  const dpEnabled = campaignDp?.paymentScheme === "DP_PELUNASAN";
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}
      <FormSection title="Harga dan kuota">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nama produk" required><Input name="namaVarian" defaultValue={initial?.namaVarian} required placeholder="Contoh: Hoodie Hitam" /></Field></div>
          <Field label="Harga jual (Rp)" required><CurrencyInput name="harga" defaultValue={initial?.harga ?? ""} required placeholder="150.000" /></Field>
          <Field label="Harga modal (Rp)" hint="Dipakai untuk menghitung laba. Tidak terlihat oleh pembeli.">
            <CurrencyInput name="hpp" defaultValue={initial?.hpp ?? ""} placeholder="Boleh diisi nanti" />
            {initial?.hpp !== undefined && initial?.harga !== undefined && Number(initial.hpp) > Number(initial.harga) && (
              <p className="mt-1 text-xs font-bold text-accent-700">Harga modal lebih tinggi dari harga jual.</p>
            )}
          </Field>
          <Field label="Harga reseller (Rp)" hint="Hanya untuk reseller toko Anda. Kosongkan jika sama dengan harga jual."><CurrencyInput name="hargaReseller" defaultValue={initial?.hargaReseller ?? ""} placeholder="Opsional" /></Field>
          <Field label="Kuota" required><Input name="kuotaMaks" type="number" min={1} defaultValue={initial?.kuotaMaks} required /></Field>
          <Field label="Kategori" required><Input name="kategori" defaultValue={initial?.kategori ?? ""} required list="kategori-umum" placeholder="Contoh: Tas" /></Field>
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

      <FormSection title="Foto dan pilihan" description="Pembeli memilih ukuran dan warna saat memesan. Kosongkan jika tidak ada pilihan.">
        <div className="space-y-4">
          <VariantImagesInput value={images} onChange={setImages} campaignId={campaignId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pilihan ukuran"><VariantColorsInput kind="ukuran" value={ukuranPilihan} onChange={setUkuranPilihan} /></Field>
            <Field label="Pilihan warna"><VariantColorsInput value={warna} onChange={setWarna} /></Field>
          </div>
        </div>
      </FormSection>

      <MoreFields title="Keterangan tambahan" open={!!(initial?.deskripsi || initial?.material || initial?.ukuran || initial?.sku || initial?.label)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Deskripsi"><Textarea name="deskripsi" defaultValue={initial?.deskripsi ?? ""} rows={3} placeholder="Hal khusus tentang produk ini" /></Field></div>
          <Field label="Keterangan ukuran" hint="Untuk produk dengan satu ukuran saja."><Input name="ukuran" defaultValue={initial?.ukuran ?? ""} placeholder="Contoh: All Size atau 40 × 25 cm" /></Field>
          <Field label="Bahan"><Input name="material" defaultValue={initial?.material ?? ""} placeholder="Contoh: Kanvas" /></Field>
          <Field label="Label di katalog"><Input name="label" defaultValue={initial?.label ?? ""} placeholder="Contoh: Baru" /></Field>
          <Field label="Kode produk (SKU)"><Input name="sku" defaultValue={initial?.sku ?? ""} placeholder="Contoh: TAS-001" /></Field>
        </div>
      </MoreFields>

      <input type="hidden" name="imagesJson" value={JSON.stringify(images)} />
      <input type="hidden" name="warnaJson" value={JSON.stringify(warna)} />
      <input type="hidden" name="ukuranPilihanJson" value={JSON.stringify(ukuranPilihan)} />
      <datalist id="kategori-umum">{["Baju", "Tas", "Sepatu", "Elektronik", "Lainnya"].map((name) => <option key={name} value={name} />)}</datalist>
      <SaveBar><Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : submitLabel}</Button></SaveBar>
    </form>
  );
}
