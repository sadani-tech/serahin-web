"use client";

import { useActionState, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import {
  Button,
  Card,
  Field,
  FormError,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { VariantImagesInput } from "@/components/VariantImagesInput";
import { VariantColorsInput } from "@/components/VariantColorsInput";
import { PAYMENT_SCHEME_LABEL } from "@/lib/domain";
import { formatRupiah } from "@/lib/format";
import { RichTextEditor } from "@/components/RichTextEditor";
import type { DpTipe } from "@/lib/types";
import type { PreorderFormState } from "./actions";

type VariantRow = {
  id?: string;
  namaVarian: string;
  kuotaMaks: number | string;
  harga: number | string;
  images: string[]; // galeri gambar (URL); [0] = utama
  warna: string[]; // opsi warna
  ukuranPilihan: string[];
  kategori: string;
  label: string;
  ukuran: string;
  material: string;
  sku: string;
  deskripsi: string;
  vendorId: string;
  perluTinjau?: boolean; // harga hasil migrasi (OQ3)
  terisi?: number; // untuk info di mode edit
  expanded?: boolean; // UI-only: expand/collapse, tidak dikirim ke server
};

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
  variants?: VariantRow[];
};

export function PreorderForm({
  action,
  initial,
  submitLabel,
  vendors = [],
  includeVariants = false,
}: {
  action: (
    prev: PreorderFormState,
    formData: FormData,
  ) => Promise<PreorderFormState>;
  initial?: PreorderFormValues;
  submitLabel: string;
  vendors?: VendorOption[];
  /** Dipakai hanya untuk kompatibilitas UI lama; v2.3.5 memakai tab Produk. */
  includeVariants?: boolean;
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
  const selectedVendors = vendors.filter((vendor) =>
    selectedVendorIds.includes(vendor.id),
  );
  const emptyVariant = (): VariantRow => ({
    namaVarian: "",
    kuotaMaks: "",
    harga: "",
    images: [],
    warna: [],
    ukuranPilihan: [],
    kategori: "",
    label: "",
    ukuran: "",
    material: "",
    sku: "",
    deskripsi: "",
    vendorId: selectedVendorIds.length === 1 ? selectedVendorIds[0] : "",
    expanded: true,
  });
  const [variants, setVariants] = useState<VariantRow[]>(
    initial?.variants && initial.variants.length > 0
      ? initial.variants.map((row) => ({
          ...row,
          expanded: row.namaVarian.trim().length === 0,
        }))
      : [emptyVariant()],
  );

  const addVariant = () => setVariants((v) => [...v, emptyVariant()]);
  const removeVariant = (i: number) =>
    setVariants((v) => (v.length > 1 ? v.filter((_, idx) => idx !== i) : v));
  const updateVariant = (i: number, patch: Partial<VariantRow>) =>
    setVariants((v) =>
      v.map((row, idx) => (idx === i ? { ...row, ...patch } : row)),
    );

  const toggleVendor = (vendorId: string) => {
    const selected = selectedVendorIds.includes(vendorId);
    const nextVendorIds = selected
      ? selectedVendorIds.filter((id) => id !== vendorId)
      : [...selectedVendorIds, vendorId];
    setSelectedVendorIds(nextVendorIds);
    setVariants((current) =>
      current.map((variant) => ({
        ...variant,
        vendorId: selected
          ? variant.vendorId === vendorId
            ? nextVendorIds.length === 1
              ? nextVendorIds[0]
              : ""
            : variant.vendorId
          : selectedVendorIds.length === 0 && !variant.vendorId
            ? vendorId
            : variant.vendorId,
      })),
    );
  };

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && <FormError message={state.error} />}

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-sand-900">
          Detail Produk
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nama produk" required>
              <Input
                name="namaProduk"
                defaultValue={initial?.namaProduk}
                placeholder="mis. Kaos Komunitas Batch 1"
                required
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field
              label="Deskripsi"
              hint="Tampil di formulir PO publik dengan format teks kaya."
            >
              <RichTextEditor
                name="deskripsi"
                defaultValue={initial?.deskripsi ?? ""}
                placeholder="Bahan, spesifikasi, catatan penting…"
              />
            </Field>
          </div>
        </div>
        <p className="mt-3 text-xs text-sand-500">
          Sejak v1.5, harga ditetapkan per varian (lihat bagian Varian & Kuota),
          bukan satu harga untuk seluruh Batch PO.
        </p>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-sand-900">
          Slug &amp; SEO halaman publik
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field
              label="Slug produk"
              hint="Bagian URL halaman katalog publik (dikosongkan = otomatis dari nama produk)."
            >
              <Input
                name="productSlug"
                defaultValue={initial?.productSlug}
                placeholder="mis. kaos-komunitas-batch-1"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Judul SEO" hint="Tampil sebagai judul tab browser & hasil pencarian.">
              <Input
                name="seoTitle"
                defaultValue={initial?.seoTitle}
                placeholder="mis. Kaos Komunitas Batch 1 — Pre-Order Serahin"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Deskripsi SEO" hint="Tampil sebagai ringkasan hasil pencarian.">
              <Input
                name="seoDescription"
                defaultValue={initial?.seoDescription}
                placeholder="Ringkasan singkat untuk mesin pencari"
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-sand-900">Jadwal PO</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Buka PO" required hint="Tanggal dan jam (WIB)">
            <Input
              name="tanggalBuka"
              type="datetime-local"
              defaultValue={initial?.tanggalBuka}
              required
            />
          </Field>
          <Field label="Tutup PO (deadline)" required hint="Tanggal dan jam (WIB)">
            <Input
              name="tanggalTutup"
              type="datetime-local"
              defaultValue={initial?.tanggalTutup}
              required
            />
          </Field>
          <Field label="Estimasi produksi selesai" hint="Tanggal dan jam (WIB)">
            <Input
              name="estimasiProduksi"
              type="datetime-local"
              defaultValue={initial?.estimasiProduksi}
            />
          </Field>
          <Field label="Estimasi kirim" hint="Tanggal dan jam (WIB)">
            <Input
              name="estimasiKirim"
              type="datetime-local"
              defaultValue={initial?.estimasiKirim}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-sand-900">
          Skema Pembayaran
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Skema" required>
            <Select
              name="paymentScheme"
              value={scheme}
              onChange={(e) =>
                setScheme(e.target.value as "DP_PELUNASAN" | "LUNAS")
              }
            >
              {Object.entries(PAYMENT_SCHEME_LABEL).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          {scheme === "DP_PELUNASAN" && (
            <Field
              label="Tipe DP"
              hint="Persentase dari total, atau nominal tetap."
            >
              <Select
                name="dpTipe"
                value={dpTipe}
                onChange={(e) => setDpTipe(e.target.value as DpTipe)}
              >
                <option value="PERSEN">Persentase (%)</option>
                <option value="NOMINAL">Nominal tetap (Rp)</option>
              </Select>
            </Field>
          )}
          {scheme === "DP_PELUNASAN" && dpTipe === "PERSEN" && (
            <Field label="Persentase DP (%)" hint="Contoh: 50 untuk DP 50%">
              <Input
                name="dpPercent"
                type="number"
                min={1}
                max={99}
                defaultValue={initial?.dpPercent ?? 50}
              />
            </Field>
          )}
          {scheme === "DP_PELUNASAN" && dpTipe === "NOMINAL" && (
            <Field
              label="Nominal DP (Rp)"
              required
              hint="DP tetap per pesanan, mis. 100.000"
            >
              <CurrencyInput
                name="dpNominal"
                defaultValue={initial?.dpNominal ?? ""}
                placeholder="100.000"
                required
              />
            </Field>
          )}
          <Field
            label="Deadline pelunasan"
            hint="Tanggal dan jam (WIB). Buyer yang belum lunas menerima email pengingat 3 hari dan 1 hari sebelumnya. Kosongkan jika tidak ada batas."
          >
            <Input
              name="deadlinePelunasan"
              type="datetime-local"
              defaultValue={initial?.deadlinePelunasan}
            />
          </Field>
        </div>
        {scheme === "DP_PELUNASAN" && (
          <div className="mt-4">
            <Field
              label="Instruksi pelunasan (v1.8)"
              hint="Tampil di portal pembeli saat status DP Diterima. Sertakan opsi pengiriman, link checkout Shopee, dan nomor rekening TF."
            >
              <RichTextEditor
                name="deskripsiPelunasan"
                defaultValue={initial?.deskripsiPelunasan ?? ""}
                placeholder="Halo! Tas kamu sudah bisa dilunasi. Ada dua opsi pengiriman…"
              />
            </Field>
          </div>
        )}
        <div className="mt-4">
          <Field
            label="Link Checkout Shopee"
            hint={
              scheme === "DP_PELUNASAN"
                ? "Ditampilkan di portal saat pembeli memilih opsi Checkout Shopee pada tahap pelunasan."
                : "Ditampilkan di formulir pesanan saat pembeli memilih opsi Checkout Shopee (skema Lunas langsung)."
            }
          >
            <Input
              name="linkCheckoutShopee"
              type="url"
              defaultValue={initial?.linkCheckoutShopee}
              placeholder="https://shopee.co.id/..."
            />
          </Field>
          <Field
            label="Nominal checkout Shopee per barang"
            hint="Bagian harga yang dibayar pembeli di Shopee (split payment, bukan potongan harga). Sisanya ditagih di Serahin, tanpa unggah bukti."
          >
            <CurrencyInput
              name="nominalCheckoutShopee"
              defaultValue={initial?.nominalCheckoutShopee}
              placeholder="Contoh: 100000"
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 text-sm font-semibold text-sand-900">Vendor</h3>
        <p className="mb-3 text-xs text-sand-500">
          Pilih satu atau lebih vendor. Vendor per item ditentukan pada bagian
          varian.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {vendors.map((vendor) => {
            const selected = selectedVendorIds.includes(vendor.id);
            return (
              <label
                key={vendor.id}
                className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${
                  selected
                    ? "border-brand-500 bg-brand-50"
                    : "border-sand-200 bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  name="vendorIds"
                  value={vendor.id}
                  checked={selected}
                  onChange={() => toggleVendor(vendor.id)}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold text-sand-900">
                    {vendor.nama}
                  </span>
                  <span className="mt-0.5 block text-xs text-sand-500">
                    Rating {vendor.avgRating ?? "—"} · {vendor.jumlahKampanye}{" "}
                    Batch PO · {vendor.jumlahTelat}× telat
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {vendors.length === 0 && (
          <p className="text-sm text-sand-500">Belum ada vendor tersimpan.</p>
        )}
      </Card>

      {includeVariants && (
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-sand-900">
              Varian & Kuota
            </h3>
          </div>
          {/* Varian dikirim sebagai satu field JSON (mendukung images/warna bersarang). */}
          <input
            type="hidden"
            name="variantsJson"
            value={JSON.stringify(
              variants.map(({ expanded, ...row }) => (void expanded, row)),
            )}
          />
          <datalist id="kategori-umum">
            <option value="Sepatu" />
            <option value="Tas" />
            <option value="Baju" />
            <option value="Elektronik" />
            <option value="Others" />
          </datalist>
          <div className="space-y-3">
            {variants.map((v, i) => {
              const isFilled = v.namaVarian.trim().length > 0;
              const isExpanded = v.expanded !== false;
              return (
                <div key={i} className="rounded-lg border border-sand-200 p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateVariant(i, { expanded: !isExpanded })
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      aria-expanded={isExpanded}
                    >
                      <span
                        className={`shrink-0 text-sand-400 transition-transform ${
                          isExpanded ? "rotate-90" : ""
                        }`}
                      >
                        ▶
                      </span>
                      <span className="truncate text-sm font-semibold text-sand-900">
                        {isFilled
                          ? v.namaVarian
                          : `Varian ${i + 1} (belum diisi)`}
                      </span>
                      {!isExpanded && isFilled && (
                        <span className="truncate text-xs font-normal text-sand-500">
                          {v.kategori && `${v.kategori} · `}
                          {v.harga ? `${formatRupiah(v.harga)} · ` : ""}
                          Kuota {v.kuotaMaks || 0}
                        </span>
                      )}
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => removeVariant(i)}
                      className="shrink-0 text-rose-600"
                      disabled={variants.length === 1}
                      title="Hapus varian"
                    >
                      Hapus
                    </Button>
                  </div>
                  {isExpanded && (
                    <>
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <div className="min-w-40 flex-1">
                          <Field label="Nama varian">
                            <Input
                              value={v.namaVarian}
                              onChange={(e) =>
                                updateVariant(i, { namaVarian: e.target.value })
                              }
                              placeholder="mis. Sepatu Keren"
                            />
                          </Field>
                        </div>
                        <div className="w-28">
                          <Field label="Harga (Rp)">
                            <CurrencyInput
                              value={v.harga}
                              onValueChange={(raw) =>
                                updateVariant(i, {
                                  harga: raw,
                                  perluTinjau: false,
                                })
                              }
                              placeholder="150.000"
                            />
                          </Field>
                        </div>
                        <div className="w-24">
                          <Field label="Kuota">
                            <Input
                              type="number"
                              min={v.terisi ?? 1}
                              value={v.kuotaMaks}
                              onChange={(e) =>
                                updateVariant(i, { kuotaMaks: e.target.value })
                              }
                              placeholder="20"
                            />
                          </Field>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {selectedVendors.length > 0 && (
                          <Field label="Vendor item" required>
                            <Select
                              value={v.vendorId}
                              onChange={(e) =>
                                updateVariant(i, { vendorId: e.target.value })
                              }
                              required
                            >
                              <option value="">— pilih vendor —</option>
                              {selectedVendors.map((vendor) => (
                                <option key={vendor.id} value={vendor.id}>
                                  {vendor.nama}
                                </option>
                              ))}
                            </Select>
                          </Field>
                        )}
                        <Field label="Kategori" required>
                          <Input
                            value={v.kategori}
                            onChange={(e) =>
                              updateVariant(i, { kategori: e.target.value })
                            }
                            list="kategori-umum"
                            placeholder="mis. Tas"
                            required
                          />
                        </Field>
                        <Field label="Label katalog (opsional)">
                          <Input
                            value={v.label}
                            onChange={(e) =>
                              updateVariant(i, { label: e.target.value })
                            }
                            placeholder="mis. New Arrival"
                          />
                        </Field>
                        <Field label="Ukuran tetap (opsional)" hint="Contoh: All Size. Untuk beberapa ukuran, isi Pilihan ukuran.">
                          <Input
                            value={v.ukuran}
                            onChange={(e) =>
                              updateVariant(i, { ukuran: e.target.value })
                            }
                            placeholder="mis. M atau 40 × 25 cm"
                          />
                        </Field>
                        <Field label="Pilihan ukuran (opsional)">
                          <VariantColorsInput kind="ukuran" value={v.ukuranPilihan ?? []} onChange={(ukuranPilihan) => updateVariant(i, { ukuranPilihan })} />
                        </Field>
                        <Field label="Material (opsional)">
                          <Input
                            value={v.material}
                            onChange={(e) =>
                              updateVariant(i, { material: e.target.value })
                            }
                            placeholder="mis. Kanvas"
                          />
                        </Field>
                        <Field label="SKU produk (opsional)">
                          <Input
                            value={v.sku}
                            onChange={(e) =>
                              updateVariant(i, { sku: e.target.value })
                            }
                            placeholder="mis. TAS-001"
                          />
                        </Field>
                        <Field label="Deskripsi varian (opsional)">
                          <Textarea
                            value={v.deskripsi}
                            onChange={(e) =>
                              updateVariant(i, { deskripsi: e.target.value })
                            }
                            placeholder="Detail khusus varian ini"
                            rows={2}
                          />
                        </Field>
                        <VariantImagesInput
                          value={v.images}
                          onChange={(images) => updateVariant(i, { images })}
                        />
                        <Field label="Opsi warna (opsional)">
                          <VariantColorsInput
                            value={v.warna}
                            onChange={(warna) => updateVariant(i, { warna })}
                          />
                        </Field>
                      </div>
                      {v.perluTinjau && (
                        <p className="mt-1 text-xs text-amber-600">
                          ⚠ Harga hasil migrasi — mohon ditinjau/disesuaikan
                          bila perlu.
                        </p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3">
            <Button type="button" variant="secondary" onClick={addVariant}>
              + Tambah varian
            </Button>
          </div>
          {variants.some((v) => v.terisi && v.terisi > 0) && (
            <p className="mt-3 text-xs text-sand-500">
              Kuota tidak dapat diturunkan di bawah jumlah pesanan yang sudah
              terisi. Varian yang sudah punya pesanan tidak bisa dihapus.
            </p>
          )}
        </Card>
      )}

      {/* Spacer supaya konten terakhir tidak tertutup tombol floating di mobile. */}
      <div className="h-20 lg:hidden" />

      <div className="safe-bottom fixed inset-x-0 bottom-[57px] z-30 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur lg:static lg:inset-auto lg:z-auto lg:flex lg:justify-end lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none">
        <Button type="submit" disabled={pending} className="w-full lg:w-auto">
          {pending ? "Menyimpan…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
