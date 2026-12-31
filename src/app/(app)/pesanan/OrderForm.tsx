"use client";

import { useActionState, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { FormSection, SaveBar } from "@/components/page";
import { Button, DeleteIconButton, EmptyState, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { FileUploadField } from "@/components/FileUploadField";
import { CurrencyInput } from "@/components/CurrencyInput";
import { VariantPickerModal } from "@/components/VariantPickerModal";
import { formatRupiah } from "@/lib/format";
import { discountLabel, promoPricer, promoText, type PromoRule } from "@/lib/quantity-promo";
import type { OrderFormState } from "./actions";

export type VariantOption = {
  id: string;
  namaVarian: string;
  sisa: number; // sisa kuota
  harga: number;
  hargaReseller?: number | null;
  warna?: string[]; // opsi warna (bila ada)
  ukuranPilihan?: string[];
};

type Row = { variantId: string; jumlah: number; warna?: string; ukuran?: string };
/** Baris keranjang internal — `rowId` membedakan beberapa baris warna untuk
 * varian yang sama (v2.3.7 FR-37.18), karena `variantId` saja tidak lagi unik. */
type CartRow = Row & { rowId: string };

let rowIdCounter = 0;
function nextRowId(): string {
  rowIdCounter += 1;
  return `row-${rowIdCounter}`;
}

/** Pisahkan kontak gabungan "wa, email" menjadi field terpisah. */
function splitKontak(kontak?: string): { wa: string; email: string } {
  const parts = (kontak ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const email = parts.find((p) => p.includes("@")) ?? "";
  const wa = parts.find((p) => !p.includes("@")) ?? "";
  return { wa, email };
}

export function OrderForm({
  action,
  variants: storeVariants,
  initial,
  promotion,
  resellerEmails = [],
  submitLabel,
  withBuktiPembayaran = false,
}: {
  action: (
    prev: OrderFormState,
    formData: FormData,
  ) => Promise<OrderFormState>;
  variants: VariantOption[];
  /** Email reseller aktif toko ini; pesanan untuk mereka memakai harga reseller. */
  resellerEmails?: string[];
  promotion?: { name: string; promoMinQuantity: number | null; promoRules?: PromoRule[]; promoDiscountPerUnit: number; isActive: boolean } | null;
  initial?: {
    namaPembeli?: string;
    kontak?: string;
    catatan?: string;
    items?: (Row & { hargaSaatPesan?: number })[];
  };
  submitLabel: string;
  /** Tampilkan field unggah bukti pembayaran (hanya saat buat pesanan baru). */
  withBuktiPembayaran?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  useOverlayWhilePending(pending);

  const { wa: initialWa, email: initialEmail } = splitKontak(initial?.kontak);

  const [cart, setCart] = useState<CartRow[]>(
    (initial?.items?.filter((it) => it.variantId) ?? []).map((it) => ({
      ...it,
      rowId: nextRowId(),
    })),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [email, setEmail] = useState(initialEmail);
  const isReseller = resellerEmails.includes(email.trim().toLowerCase());
  const variants = isReseller ? storeVariants : storeVariants.map((variant) => ({ ...variant, hargaReseller: null }));

  const varById = new Map(variants.map((v) => [v.id, v]));
  const inCart = new Set(cart.map((r) => r.variantId));

  const addToCart = (variantId: string) =>
    setCart((c) => {
      const variant = varById.get(variantId);
      // Varian tanpa opsi warna tetap satu baris per varian (perilaku lama).
      // Varian dengan opsi warna boleh punya beberapa baris sekaligus, mis.
      // Merah 2 + Kuning 1 dalam satu pesanan (v2.3.7 FR-37.18).
      if (!variant?.warna?.length && !variant?.ukuranPilihan?.length && c.some((r) => r.variantId === variantId))
        return c;
      return [...c, { rowId: nextRowId(), variantId, jumlah: 1 }];
    });
  const setQty = (rowId: string, jumlah: number) =>
    setCart((c) =>
      c.map((r) => (r.rowId === rowId ? { ...r, jumlah: Math.max(1, jumlah) } : r)),
    );
  const removeItem = (rowId: string) =>
    setCart((c) => c.filter((r) => r.rowId !== rowId));
  const setWarna = (rowId: string, warna: string) =>
    setCart((c) => c.map((r) => (r.rowId === rowId ? { ...r, warna } : r)));
  const setUkuran = (rowId: string, ukuran: string) =>
    setCart((c) => c.map((r) => (r.rowId === rowId ? { ...r, ukuran } : r)));

  const rowKey = (row: Row) => JSON.stringify([row.variantId, row.warna ?? null, row.ukuran ?? null, row.jumlah]);
  const unchangedItems = Boolean(initial?.items &&
    initial.items.length === cart.length &&
    initial.items.map(rowKey).sort().join("|") === cart.map(rowKey).sort().join("|"));
  const promo = promoPricer(
    promotion?.isActive ? promotion : null,
    cart.map((row) => ({ price: varById.get(row.variantId)?.harga ?? 0, quantity: row.jumlah })),
  );
  const unitPrice = (row: Row): number => {
    const variant = varById.get(row.variantId);
    if (!variant) return 0;
    if (unchangedItems) {
      const saved = initial?.items?.find((item) => rowKey(item) === rowKey(row))?.hargaSaatPesan;
      if (saved !== undefined) return saved;
    }
    return promo.priceOf(variant.harga, variant.hargaReseller);
  };
  const originalTotal = cart.reduce((s, r) => {
    const v = varById.get(r.variantId);
    return s + (v ? v.harga * r.jumlah : 0);
  }, 0);
  const total = cart.reduce((sum, row) => sum + unitPrice(row) * row.jumlah, 0);
  const priced = cart.map((row) => {
    const variant = varById.get(row.variantId);
    return { price: variant?.harga ?? 0, resellerPrice: variant?.hargaReseller, unitPrice: unitPrice(row) };
  });
  // Pesanan lama yang isinya tidak berubah tetap memakai harga saat dipesan.
  const savings = priced.every((line) => line.unitPrice === promo.priceOf(line.price, line.resellerPrice)) ? originalTotal - total : 0;

  // Ada item berwarna yang belum memilih warna → blokir simpan.
  const warnaBelumLengkap = cart.some((r) => {
    const v = varById.get(r.variantId);
    return v?.warna && v.warna.length > 0 && !r.warna;
  });
  const ukuranBelumLengkap = cart.some((r) => {
    const v = varById.get(r.variantId);
    return v?.ukuranPilihan && v.ukuranPilihan.length > 0 && !r.ukuran;
  });

  const missing = [warnaBelumLengkap && "varian", ukuranBelumLengkap && "ukuran"].filter(Boolean).join(" dan ");
  const stepper = "grid h-9 w-9 place-items-center rounded-full text-lg text-sand-700 hover:bg-sand-100 disabled:opacity-40";

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}

      <FormSection title="Pembeli">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nama pembeli" required><Input name="namaPembeli" defaultValue={initial?.namaPembeli} placeholder="Nama lengkap" required /></Field></div>
          <Field label="Nomor WhatsApp" required><Input name="wa" inputMode="tel" defaultValue={initialWa} placeholder="081234567890" required /></Field>
          <Field label="Email" required hint={isReseller ? "Reseller toko Anda. Pesanan ini memakai harga reseller." : "Bukti pesanan dan link pembayaran dikirim ke sini."}><Input name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="nama@email.com" /></Field>
          <div className="sm:col-span-2"><Field label="Catatan"><Textarea name="catatan" rows={2} defaultValue={initial?.catatan} placeholder="Opsional" /></Field></div>
        </div>
      </FormSection>

      <FormSection title="Isi pesanan" action={cart.length > 0 && <Button type="button" variant="secondary" onClick={() => setPickerOpen(true)}>+ Tambah produk</Button>}>
        {cart.length === 0 ? (
          <EmptyState title="Belum ada produk" description="Pilih produk yang dipesan pembeli." action={<Button type="button" onClick={() => setPickerOpen(true)}>+ Tambah produk</Button>} />
        ) : (
          <ul className="divide-y divide-sand-100 border-y border-sand-100">
            {cart.map((r) => {
              const v = varById.get(r.variantId);
              // Baris lain untuk varian yang sama memakai kuota yang sama.
              const othersTotal = cart.reduce((sum, other) => other.rowId !== r.rowId && other.variantId === r.variantId ? sum + other.jumlah : sum, 0);
              const maxQty = v ? Math.max(1, v.sisa - othersTotal) : undefined;
              const atMax = maxQty !== undefined && r.jumlah >= maxQty;
              return (
                <li key={r.rowId} className="py-3">
                  <input type="hidden" name="itemVariantId" value={r.variantId} />
                  <input type="hidden" name="itemJumlah" value={r.jumlah} />
                  <input type="hidden" name="itemWarna" value={r.warna ?? ""} />
                  <input type="hidden" name="itemUkuran" value={r.ukuran ?? ""} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-sand-900">{v ? v.namaVarian : "Produk tidak tersedia"}</p>
                      <p className="text-xs text-sand-500">{v ? `${formatRupiah(unitPrice(r))} per unit · sisa ${Math.max(0, v.sisa)}` : "—"}</p>
                    </div>
                    <b className="shrink-0 text-sm text-sand-900">{v ? formatRupiah(unitPrice(r) * r.jumlah) : "—"}</b>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {!!v?.warna?.length && (
                      <Select aria-label={`Varian ${v.namaVarian}`} value={r.warna ?? ""} onChange={(e) => setWarna(r.rowId, e.target.value)} className={`h-10 w-36 ${r.warna ? "" : "!border-accent-400"}`}>
                        <option value="">Pilih varian</option>
                        {v.warna.map((w) => <option key={w} value={w}>{w}</option>)}
                      </Select>
                    )}
                    {!!v?.ukuranPilihan?.length && (
                      <Select aria-label={`Ukuran ${v.namaVarian}`} value={r.ukuran ?? ""} onChange={(e) => setUkuran(r.rowId, e.target.value)} className={`h-10 w-36 ${r.ukuran ? "" : "!border-accent-400"}`}>
                        <option value="">Pilih ukuran</option>
                        {v.ukuranPilihan.map((size) => <option key={size} value={size}>{size}</option>)}
                      </Select>
                    )}
                    <div className="ml-auto flex items-center gap-1">
                      <div className="flex items-center rounded-full border border-sand-300">
                        <button type="button" onClick={() => setQty(r.rowId, r.jumlah - 1)} disabled={r.jumlah <= 1} className={stepper} aria-label="Kurangi">−</button>
                        <span className="w-7 text-center text-sm font-bold tabular-nums">{r.jumlah}</span>
                        <button type="button" onClick={() => setQty(r.rowId, r.jumlah + 1)} disabled={atMax} className={stepper} aria-label="Tambah">+</button>
                      </div>
                      <DeleteIconButton title="Hapus dari pesanan" onClick={() => removeItem(r.rowId)} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {cart.length > 0 && (
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="text-sm text-sand-500">
              {cart.reduce((s, r) => s + r.jumlah, 0)} unit
              {promotion?.isActive && <span className="block text-brand-700">Promo {promotion.name}: {promoText(promotion)}.</span>}
              {savings > 0 && <span className="block font-bold text-brand-700">{discountLabel(priced)} {formatRupiah(savings)}</span>}
            </p>
            <p className="shrink-0 text-right text-sm text-sand-500">Total<b className="block text-xl text-sand-900">{formatRupiah(total)}</b></p>
          </div>
        )}
      </FormSection>

      {withBuktiPembayaran && (
        <FormSection title="Pembayaran yang sudah diterima" description="Setelah disimpan, pembayaran ini masuk ke Verifikasi.">
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Field label="Jumlah dibayar (Rp)" required hint={total > 0 ? `Total pesanan ${formatRupiah(total)}.` : undefined}><CurrencyInput name="jumlahBayar" required placeholder="0" /></Field>
            <FileUploadField name="buktiPembayaran" label="Bukti pembayaran" hint="JPG, PNG, WEBP, atau PDF, maksimal 4 MB." required />
          </div>
        </FormSection>
      )}

      <SaveBar note={missing ? `Pilih ${missing} dulu.` : undefined}>
        <Button type="submit" disabled={pending || cart.length === 0 || warnaBelumLengkap || ukuranBelumLengkap}>{pending ? "Menyimpan…" : submitLabel}</Button>
      </SaveBar>

      <VariantPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        variants={variants}
        inCart={inCart}
        onPick={addToCart}
      />
    </form>
  );
}
