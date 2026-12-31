"use client";

import { useActionState, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { FormSection, MoreFields, SaveBar } from "@/components/page";
import { Button, Field, FormError, Input, Select } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { PAYMENT_SCHEME_LABEL } from "@/lib/domain";
import { RichTextEditor } from "@/components/RichTextEditor";
import type { DpTipe } from "@/lib/types";
import type { PreorderFormState } from "./actions";

export type VendorOption = {
  id: string;
  nama: string;
  avgRating: number | null;
  jumlahTelat: number;
  jumlahKampanye: number;
};

export type PreorderFormValues = {
  namaProduk?: string;
  deskripsi?: string;
  productSlug?: string;
  seoTitle?: string;
  seoDescription?: string;
  deskripsiPelunasan?: string;
  linkCheckoutShopee?: string;
  nominalCheckoutShopee?: number | string;
  tanggalBuka?: string;
  tanggalTutup?: string;
  estimasiProduksi?: string;
  estimasiKirim?: string;
  paymentScheme?: "DP_PELUNASAN" | "LUNAS";
  dpTipe?: DpTipe;
  dpPercent?: number | string;
  dpNominal?: number | string;
  deadlinePelunasan?: string;
  vendorIds?: string[];
};

export function PreorderForm({
  action,
  initial,
  submitLabel,
  vendors = [],
}: {
  action: (
    prev: PreorderFormState,
    formData: FormData,
  ) => Promise<PreorderFormState>;
  initial?: PreorderFormValues;
  submitLabel: string;
  vendors?: VendorOption[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  useOverlayWhilePending(pending);
  const [scheme, setScheme] = useState(
    initial?.paymentScheme ?? "DP_PELUNASAN",
  );
  const [dpTipe, setDpTipe] = useState<DpTipe>(initial?.dpTipe ?? "PERSEN");
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>(
    initial?.vendorIds ?? [],
  );
  const toggleVendor = (vendorId: string) =>
    setSelectedVendorIds((current) => current.includes(vendorId) ? current.filter((id) => id !== vendorId) : [...current, vendorId]);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}

      <FormSection title="Informasi Batch PO" description="Harga dan kuota diisi per produk setelah Batch PO dibuat.">
        <div className="space-y-4">
          <Field label="Nama Batch PO" required>
            <Input name="namaProduk" defaultValue={initial?.namaProduk} placeholder="Contoh: Gamis Lebaran Batch 1" required />
          </Field>
          <Field label="Deskripsi" hint="Tampil di halaman pemesanan.">
            <RichTextEditor name="deskripsi" defaultValue={initial?.deskripsi ?? ""} placeholder="Bahan, ukuran, dan hal yang perlu diketahui pembeli" />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Jadwal" description="Semua jam memakai WIB.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="PO dibuka" required><Input name="tanggalBuka" type="datetime-local" defaultValue={initial?.tanggalBuka} required /></Field>
          <Field label="PO ditutup" required><Input name="tanggalTutup" type="datetime-local" defaultValue={initial?.tanggalTutup} required /></Field>
          <Field label="Perkiraan produksi selesai"><Input name="estimasiProduksi" type="datetime-local" defaultValue={initial?.estimasiProduksi} /></Field>
          <Field label="Perkiraan kirim"><Input name="estimasiKirim" type="datetime-local" defaultValue={initial?.estimasiKirim} /></Field>
        </div>
      </FormSection>

      <FormSection title="Pembayaran">
        <div className="space-y-4">
          <div role="radiogroup" aria-label="Cara bayar" className="grid gap-3 sm:grid-cols-2">
            {SCHEMES.map((option) => (
              <label key={option.value} className={`cursor-pointer rounded-2xl border p-4 transition ${scheme === option.value ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-sand-200 hover:border-brand-300"}`}>
                <span className="flex items-center gap-2.5"><input type="radio" name="paymentScheme" value={option.value} checked={scheme === option.value} onChange={() => setScheme(option.value)} className="h-4 w-4 accent-brand-600" /><b className="text-sm text-sand-900">{PAYMENT_SCHEME_LABEL[option.value]}</b></span>
                <span className="mt-1 block pl-6.5 text-sm text-sand-600">{option.description}</span>
              </label>
            ))}
          </div>
          {scheme === "DP_PELUNASAN" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cara hitung DP">
                <Select name="dpTipe" value={dpTipe} onChange={(e) => setDpTipe(e.target.value as DpTipe)}>
                  <option value="PERSEN">Persen dari total</option>
                  <option value="NOMINAL">Nominal tetap</option>
                </Select>
              </Field>
              {dpTipe === "PERSEN" ? (
                <Field label="Besar DP (%)" required><Input name="dpPercent" type="number" min={1} max={99} defaultValue={initial?.dpPercent ?? 50} required /></Field>
              ) : (
                <Field label="Besar DP (Rp)" required><CurrencyInput name="dpNominal" defaultValue={initial?.dpNominal ?? ""} placeholder="100.000" required /></Field>
              )}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Batas pelunasan" hint="Pembeli yang belum lunas diingatkan lewat email 3 hari dan 1 hari sebelumnya. Kosongkan jika tidak ada batas.">
              <Input name="deadlinePelunasan" type="datetime-local" defaultValue={initial?.deadlinePelunasan} />
            </Field>
          </div>
          {scheme === "DP_PELUNASAN" && (
            <Field label="Petunjuk pelunasan" hint="Tampil di halaman pesanan pembeli setelah DP diterima.">
              <RichTextEditor name="deskripsiPelunasan" defaultValue={initial?.deskripsiPelunasan ?? ""} placeholder="Contoh: Pesanan sudah siap dilunasi. Pilih dikirim lewat Shopee atau ekspedisi." />
            </Field>
          )}
        </div>
      </FormSection>

      <MoreFields title="Checkout lewat Shopee" open={!!initial?.linkCheckoutShopee || !!initial?.nominalCheckoutShopee}>
        <p className="mb-4 text-sm text-sand-500">Isi jika sebagian harga dibayar pembeli di Shopee. Sisanya tetap ditagih di Serahin dan pembeli tidak perlu mengunggah bukti Shopee.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Link produk Shopee"><Input name="linkCheckoutShopee" type="url" defaultValue={initial?.linkCheckoutShopee} placeholder="https://shopee.co.id/..." /></Field>
          <Field label="Dibayar di Shopee per barang (Rp)"><CurrencyInput name="nominalCheckoutShopee" defaultValue={initial?.nominalCheckoutShopee} placeholder="10.000" /></Field>
        </div>
      </MoreFields>

      <FormSection title="Vendor" description="Pilih yang mengerjakan Batch PO ini. Boleh lebih dari satu.">
        {vendors.length === 0 ? <p className="text-sm text-sand-500">Belum ada vendor. Anda bisa menambahkannya nanti dari menu Vendor.</p> : (
          <div className="grid gap-2 sm:grid-cols-2">
            {vendors.map((vendor) => {
              const selected = selectedVendorIds.includes(vendor.id);
              return (
                <label key={vendor.id} className={`flex cursor-pointer gap-3 rounded-2xl border p-3 transition ${selected ? "border-brand-500 bg-brand-50" : "border-sand-200 hover:border-brand-300"}`}>
                  <input type="checkbox" name="vendorIds" value={vendor.id} checked={selected} onChange={() => toggleVendor(vendor.id)} className="mt-0.5 h-4 w-4 accent-brand-600" />
                  <span className="min-w-0 text-sm"><span className="block font-bold text-sand-900">{vendor.nama}</span><span className="block text-xs text-sand-500">{[vendor.avgRating ? `Nilai ${vendor.avgRating.toLocaleString("id-ID", { maximumFractionDigits: 1 })}` : "Belum dinilai", `${vendor.jumlahKampanye} Batch PO`, vendor.jumlahTelat ? `${vendor.jumlahTelat} kali telat` : null].filter(Boolean).join(" · ")}</span></span>
                </label>
              );
            })}
          </div>
        )}
      </FormSection>

      <MoreFields title="Alamat halaman dan tampilan di Google">
        <div className="space-y-4">
          <Field label="Alamat halaman" hint="Bagian akhir link katalog. Kosongkan supaya dibuat dari nama Batch PO."><Input name="productSlug" defaultValue={initial?.productSlug} placeholder="gamis-lebaran-batch-1" /></Field>
          <Field label="Judul di Google"><Input name="seoTitle" defaultValue={initial?.seoTitle} placeholder="Contoh: Gamis Lebaran Batch 1, Pre-Order" /></Field>
          <Field label="Ringkasan di Google"><Input name="seoDescription" defaultValue={initial?.seoDescription} placeholder="Satu kalimat tentang produknya" /></Field>
        </div>
      </MoreFields>

      <SaveBar><Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : submitLabel}</Button></SaveBar>
    </form>
  );
}

const SCHEMES = [
  { value: "DP_PELUNASAN", description: "Pembeli membayar sebagian dulu, sisanya setelah barang siap." },
  { value: "LUNAS", description: "Pembeli membayar penuh saat memesan." },
] as const;
