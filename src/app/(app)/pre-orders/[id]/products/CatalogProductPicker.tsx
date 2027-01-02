"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Button, Card, Field, FormError, Input, Select } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { searchAvailableCatalogProducts, attachCatalogProduct, type PreorderFormState } from "../../actions";
import type { CampaignDpDefault } from "./ProductEditor";

type CatalogProductOption = {
  id: string;
  nama: string;
  sku: string | null;
  kategori: string | null;
  ukuran: string | null;
  ukuranPilihan: string[];
  material: string | null;
  images: string[];
  gambarUrl: string | null;
  warna: string[];
  deskripsi: string | null;
};

type Vendor = { id: string; nama: string };

function formatDpDefaultLabel(campaignDp?: CampaignDpDefault): string {
  if (!campaignDp || campaignDp.paymentScheme !== "DP_PELUNASAN")
    return "tanpa DP";
  return campaignDp.dpTipe === "NOMINAL"
    ? `Rp${Number(campaignDp.dpNominal ?? 0).toLocaleString("id-ID")} per unit`
    : `${campaignDp.dpPercent ?? 50}% dari harga`;
}

export function CatalogProductPicker({
  campaignId,
  vendors,
  campaignDp,
  onSaved,
}: {
  campaignId: string;
  vendors: Vendor[];
  campaignDp?: CampaignDpDefault;
  onSaved: () => void;
}) {
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<CatalogProductOption[]>([]);
  const [, startSearch] = useTransition();
  const [selected, setSelected] = useState<CatalogProductOption | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      startSearch(async () => {
        const rows = await searchAvailableCatalogProducts(campaignId, q || undefined);
        setOptions(rows);
        setLoaded(true);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [campaignId, q]);

  if (selected) {
    return (
      <AttachForm
        campaignId={campaignId}
        produk={selected}
        vendors={vendors}
        campaignDp={campaignDp}
        onBack={() => setSelected(null)}
        onSaved={onSaved}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Input
        autoFocus
        placeholder="Cari nama, SKU, atau kategori"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="max-h-80 overflow-y-auto rounded-xl border border-sand-200">
        {loaded && options.length === 0 ? (
          <p className="p-5 text-center text-sm text-sand-500">
            {q
              ? "Tidak ada produk yang cocok."
              : "Belum ada produk tersimpan. Buat produk baru dulu."}
          </p>
        ) : (
          <ul className="divide-y divide-sand-100">
            {options.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelected(p)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sand-50"
                >
                  {p.gambarUrl ? (
                    <img src={p.gambarUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="h-10 w-10 shrink-0 rounded-lg bg-sand-100" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-sand-900">{p.nama}</span>
                    <span className="block truncate text-xs text-sand-500">
                      {[p.kategori, p.sku ? `SKU ${p.sku}` : null].filter(Boolean).join(" · ") || "-"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AttachForm({
  campaignId,
  produk,
  vendors,
  campaignDp,
  onBack,
  onSaved,
}: {
  campaignId: string;
  produk: CatalogProductOption;
  vendors: Vendor[];
  campaignDp?: CampaignDpDefault;
  onBack: () => void;
  onSaved: () => void;
}) {
  const action = attachCatalogProduct.bind(null, campaignId, produk.id);
  const [state, formAction, pending] = useActionState(async (prev: PreorderFormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result?.saved) onSaved();
    return result;
  }, undefined);
  const [dpKustom, setDpKustom] = useState(false);
  const [dpTipe, setDpTipe] = useState<"PERSEN" | "NOMINAL">("PERSEN");
  const dpEnabled = campaignDp?.paymentScheme === "DP_PELUNASAN";
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="inModal" value="1" />
      {state?.error && <FormError message={state.error} />}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-sand-50 p-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-sand-900">{produk.nama}</p>
            <p className="truncate text-xs text-sand-500">
              {[produk.kategori, produk.sku ? `SKU ${produk.sku}` : null].filter(Boolean).join(" · ") || "Dari daftar Produk"}
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={onBack}>
            Ganti
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Harga jual (Rp)" required>
            <CurrencyInput name="harga" required placeholder="150.000" />
          </Field>
          <Field label="Harga modal (Rp)" hint="Dipakai untuk menghitung laba. Tidak terlihat oleh pembeli.">
            <CurrencyInput name="hpp" placeholder="Boleh diisi nanti" />
          </Field>
          <Field label="Harga reseller (Rp)" hint="Hanya untuk reseller toko Anda. Kosongkan jika sama dengan harga jual.">
            <CurrencyInput name="hargaReseller" placeholder="Opsional" />
          </Field>
          <Field label="Kuota" required>
            <Input name="kuotaMaks" type="number" min={1} required />
          </Field>
          {vendors.length > 0 && (
            <Field label="Dikerjakan vendor" required={vendors.length > 1}>
              <Select name="vendorId" defaultValue={vendors.length === 1 ? vendors[0].id : ""} required={vendors.length > 1}>
                {vendors.length > 1 && <option value="">Pilih vendor</option>}
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.nama}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Label di katalog">
            <Input name="label" placeholder="Contoh: Baru" />
          </Field>
          {dpEnabled && (
            <div className="sm:col-span-2 rounded-2xl border border-sand-200 bg-cream-soft p-4">
              <label className="flex items-center gap-2 text-sm font-semibold text-sand-800">
                <input type="checkbox" checked={dpKustom} onChange={(e) => setDpKustom(e.target.checked)} className="h-4 w-4 accent-brand-600" />
                DP khusus untuk produk ini
              </label>
              <p className="mt-1 text-xs text-sand-500">
                Tanpa ini, DP mengikuti Batch PO: {formatDpDefaultLabel(campaignDp)}.
              </p>
              {dpKustom && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Cara hitung DP">
                    <Select name="dpTipe" value={dpTipe} onChange={(e) => setDpTipe(e.target.value as "PERSEN" | "NOMINAL")}>
                      <option value="PERSEN">Persen dari harga</option>
                      <option value="NOMINAL">Nominal per unit</option>
                    </Select>
                  </Field>
                  {dpTipe === "NOMINAL" ? (
                    <Field label="Besar DP (Rp)">
                      <CurrencyInput name="dpNominal" placeholder="50.000" />
                    </Field>
                  ) : (
                    <Field label="Besar DP (%)">
                      <Input name="dpPercent" type="number" min={1} max={100} placeholder="70" />
                    </Field>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <input type="hidden" name="imagesJson" value="[]" />
      </Card>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Tambahkan ke Batch PO"}
        </Button>
      </div>
    </form>
  );
}
