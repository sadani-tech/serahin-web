"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button, Field, FormError, Textarea } from "@/components/ui";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { ToastFeedback } from "@/components/Toast";
import type { TransferAccount } from "@/components/TransferAccountList";
import { Pill } from "@/components/page";
import { GatewayMethodSelect } from "@/components/GatewayMethodSelect";
import { formatRupiah } from "@/lib/format";
import { METODE_PENGIRIMAN_LABEL } from "@/lib/domain";
import type { MetodePengiriman } from "@/lib/types";
import {
  getSettlementPreview,
  startPortalGatewayPayment,
  submitPortalSettlement,
  type PortalPaymentState,
} from "../actions";
import { OptionCard } from "@/components/buyer/OptionCard";
import { ChannelOptions, TransferBox, transferAccounts, type LegacyTransfer, type PortalChannel } from "./PaymentChannelFields";

type SettlementItem = {
  id: string;
  jumlah: number;
  hargaSaatPesan: string;
  hargaSebelumPromo: number | null;
  warna: string | null;
  ukuran: string | null;
  variant: { namaVarian: string; gambarUrl: string | null };
};

// Pelunasan per produk (v2.3.7): nominal mengikuti produk yang dicentang.
// Tahap DP memakai PortalPaymentForm.
export function PortalSettlementForm({
  token,
  items,
  unsettledItemIds,
  pendingItemIds,
  gatewayAvailable = false,
  manualTransfer,
  manualTransfers,
  shopeeEnabled,
  linkCheckoutShopee,
}: {
  token: string;
  items: SettlementItem[];
  unsettledItemIds: string[];
  /** Produk yang pelunasannya sedang diperiksa Seller; tidak bisa dipilih lagi. */
  pendingItemIds: string[];
  gatewayAvailable?: boolean;
  manualTransfer?: LegacyTransfer;
  manualTransfers?: TransferAccount[];
  shopeeEnabled: boolean;
  linkCheckoutShopee?: string | null;
}) {
  const [state, formAction, manualPending] = useActionState<PortalPaymentState, FormData>(withUploadGuard(submitPortalSettlement.bind(null, token)), undefined);
  const [gwState, gwFormAction, gwPending] = useActionState<PortalPaymentState, FormData>(withUploadGuard(startPortalGatewayPayment.bind(null, token)), undefined);
  const pending = manualPending || gwPending;
  const [channel, setChannel] = useState<PortalChannel>(gatewayAvailable ? "GATEWAY" : "MANUAL_TRANSFER");
  const gateway = channel === "GATEWAY";
  const accounts = transferAccounts(manualTransfers, manualTransfer);
  const manualReady = accounts.length > 0;
  const payable = items.filter((item) => unsettledItemIds.includes(item.id) && !pendingItemIds.includes(item.id));

  const [selected, setSelected] = useState<Set<string>>(() => new Set(payable.map((item) => item.id)));
  const shippingOptions = (Object.keys(METODE_PENGIRIMAN_LABEL) as MetodePengiriman[]).filter((option) => option !== "SHOPEE" || shopeeEnabled);
  const [metode, setMetode] = useState<MetodePengiriman | "">(shippingOptions.length === 1 ? shippingOptions[0] : "");
  const [alamat, setAlamat] = useState("");
  const [preview, setPreview] = useState<{ key: string; dueTotal: number; shopeeCredited: number; shopeeMaxAmount: number; bankAmountIfShopee: number; error?: string }>({
    key: "",
    dueTotal: 0,
    shopeeCredited: 0,
    shopeeMaxAmount: 0,
    bankAmountIfShopee: 0,
  });
  const [localError, setLocalError] = useState<string | undefined>();
  const paymentAttemptKey = useRef<string | null>(null);

  const selectionKey = [...selected].sort().join(",");
  const previewReady = selectionKey.length > 0 && preview.key === selectionKey && !preview.error;
  const activePreview = previewReady ? preview : { dueTotal: 0, shopeeCredited: 0, shopeeMaxAmount: 0, bankAmountIfShopee: 0 };
  const includeShopee = metode === "SHOPEE";
  const shopeeAmount = includeShopee ? activePreview.shopeeMaxAmount : 0;
  const bankAmount = includeShopee ? activePreview.bankAmountIfShopee : activePreview.dueTotal - activePreview.shopeeCredited;
  // Bagian Shopee yang sudah tercatat (pesanan lama berbukti) tidak ditagih lagi.
  const shopeeCredited = activePreview.shopeeCredited;
  const selectedItems = items.filter((item) => selected.has(item.id));
  const priceBeforePromo = selectedItems.reduce(
    (sum, item) => sum + (item.hargaSebelumPromo ?? Number(item.hargaSaatPesan)) * item.jumlah,
    0,
  );
  const priceAfterPromo = selectedItems.reduce(
    (sum, item) => sum + Number(item.hargaSaatPesan) * item.jumlah,
    0,
  );
  const promoDiscount = priceBeforePromo - priceAfterPromo;
  const dpCovered = Math.max(0, priceAfterPromo - activePreview.dueTotal);

  useEffect(() => {
    if (!selectionKey) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await getSettlementPreview(token, selectionKey.split(","));
      if (cancelled) return;
      setPreview({
        key: selectionKey,
        dueTotal: result.dueTotal,
        shopeeCredited: result.shopeeCredited ?? 0,
        shopeeMaxAmount: result.shopeeMaxAmount,
        bankAmountIfShopee: result.bankAmountIfShopee,
        error: result.error,
      });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectionKey, token]);

  function toggleItem(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (selected.size === 0) {
      setLocalError("Pilih minimal satu produk untuk dilunasi.");
      return;
    }
    if (!previewReady) {
      setLocalError("Tagihan masih dihitung. Coba lagi sebentar.");
      return;
    }
    if (!metode) {
      setLocalError("Pilih cara pengiriman dulu.");
      return;
    }
    if (metode === "EKSPEDISI" && !alamat.trim()) {
      setLocalError("Isi alamat pengiriman lengkap.");
      return;
    }
    setLocalError(undefined);
    const fd = new FormData(e.currentTarget);
    fd.set("paymentChannel", channel);
    for (const id of selected) fd.append("itemIds", id);
    fd.set("metodePengiriman", metode);
    fd.set("alamatPengiriman", metode === "EKSPEDISI" ? alamat.trim() : "");
    if (metode === "SHOPEE") fd.set("includeShopee", "1");
    if (gateway) {
      paymentAttemptKey.current ??= crypto.randomUUID();
      fd.set("idempotencyKey", paymentAttemptKey.current);
    }
    startTransition(() => (gateway ? gwFormAction(fd) : formAction(fd)));
  }

  const errorMessage = localError ?? (preview.key === selectionKey ? preview.error : undefined) ?? state?.error ?? gwState?.error;

  if (state?.ok) {
    return (
      <p className="text-sm leading-6 text-brand-800">
        <ToastFeedback success="Bukti pelunasan terkirim." />
        Bukti pelunasan terkirim. Statusnya berubah setelah Seller memeriksanya.
      </p>
    );
  }

  const shopeePart = shopeeAmount + shopeeCredited;
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMessage && <FormError message={errorMessage} />}

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-sand-900">Produk yang dilunasi</legend>
        <div className="divide-y divide-sand-100 rounded-xl border border-sand-200">
          {items.map((item) => {
            const isPending = pendingItemIds.includes(item.id);
            const settled = !unsettledItemIds.includes(item.id);
            const selectable = !settled && !isPending;
            return (
              <label
                key={item.id}
                // Beberapa browser di dalam aplikasi (mis. WhatsApp di iPhone) tidak
                // meneruskan ketukan pada label ke input, jadi pilihan ditangani di sini.
                onClick={(e) => {
                  if (!selectable) return;
                  e.preventDefault();
                  toggleItem(item.id);
                }}
                className={`flex items-center gap-3 px-3.5 py-3 text-sm ${selectable ? "cursor-pointer" : ""}`}
              >
                {selectable
                  ? <input type="checkbox" checked={selected.has(item.id)} readOnly className="pointer-events-none h-4 w-4 shrink-0 accent-brand-600" />
                  : <span className="w-4 shrink-0" />}
                <span className="min-w-0 flex-1">
                  <span className={`block break-words font-bold ${selectable ? "text-sand-900" : "text-sand-500"}`}>{item.variant.namaVarian}</span>
                  <span className="text-sand-500">{[item.warna, item.ukuran].filter(Boolean).join(", ")}{(item.warna || item.ukuran) && " · "}{item.jumlah} × {formatRupiah(item.hargaSaatPesan)}</span>
                </span>
                {isPending ? <Pill tone="warn">Diperiksa Seller</Pill> : settled && <Pill tone="good">Lunas</Pill>}
              </label>
            );
          })}
        </div>
      </fieldset>

      {selected.size > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-sand-900">Cara pengiriman</legend>
          <div className="space-y-2">
            {shippingOptions.map((option) => (
              <OptionCard
                key={option}
                name="metodePengirimanRadio"
                value={option}
                checked={metode === option}
                onSelect={() => setMetode(option)}
                title={METODE_PENGIRIMAN_LABEL[option]}
                description={option === "SHOPEE" ? "Sebagian dibayar di Shopee, sisanya di sini. Alamat ikut Shopee." : "Seller mengirim ke alamat yang Anda tulis."}
              />
            ))}
          </div>
          {metode === "EKSPEDISI" && (
            <div className="mt-3">
              <Field label="Alamat lengkap" required>
                <Textarea value={alamat} onChange={(e) => setAlamat(e.target.value)} rows={4} placeholder="Nama, nomor HP, jalan, kecamatan, kota, dan kode pos" required />
              </Field>
            </div>
          )}
          {metode === "SHOPEE" && (
            <p className="mt-3 text-sm leading-6 text-sand-600">
              Checkout juga di Shopee supaya pesanan bisa dikirim. Tidak perlu unggah buktinya.{" "}
              {linkCheckoutShopee && <a href={linkCheckoutShopee} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-700 hover:text-brand-900">Buka Shopee</a>}
            </p>
          )}
        </fieldset>
      )}

      <ChannelOptions channel={channel} onChange={setChannel} gatewayAvailable={gatewayAvailable} accounts={accounts} />
      {gwState?.error && manualReady && <p className="text-sm text-sand-600">QRIS gagal dibuat? Perbarui halaman ini dulu. Transfer manual bisa dipakai setelah tagihan QRIS dipastikan gagal atau kedaluwarsa.</p>}
      <GatewayMethodSelect amount={bankAmount} enabled={gateway && gatewayAvailable && previewReady} />
      {!gateway && manualReady && (
        <>
          <TransferBox accounts={accounts} amount={bankAmount} />
          {bankAmount > 0 && <FileUploadField name="bukti" label="Bukti transfer" required />}
        </>
      )}

      {selected.size > 0 && !previewReady && !preview.error && <p role="status" className="text-sm text-sand-500">Menghitung tagihan…</p>}
      {previewReady && (
        <dl className="space-y-2 border-t border-sand-200 pt-4 text-sm">
          <Row label="Harga produk" value={formatRupiah(priceBeforePromo)} />
          {promoDiscount > 0 && <Row label="Potongan harga" value={`−${formatRupiah(promoDiscount)}`} />}
          {dpCovered > 0 && <Row label="DP yang sudah dibayar" value={`−${formatRupiah(dpCovered)}`} />}
          {shopeePart > 0 && <Row label="Dibayar di Shopee" value={`−${formatRupiah(shopeePart)}`} />}
          <div className="flex items-baseline justify-between gap-4 pt-1">
            <dt className="font-bold text-sand-900">Bayar sekarang</dt>
            <dd className="text-2xl font-extrabold tracking-tight tabular-nums text-sand-900">{formatRupiah(bankAmount)}</dd>
          </div>
        </dl>
      )}

      <Button type="submit" loading={pending} className="min-h-12 w-full text-base" disabled={!previewReady || (gateway ? !gatewayAvailable : !manualReady)}>
        {gateway ? (previewReady ? `Bayar ${formatRupiah(bankAmount)}` : "Bayar") : bankAmount > 0 || !previewReady ? "Kirim bukti transfer" : "Kirim"}
      </Button>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-baseline justify-between gap-4"><dt className="text-sand-600">{label}</dt><dd className="tabular-nums text-sand-900">{value}</dd></div>;
}
