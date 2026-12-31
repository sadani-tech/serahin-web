"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ProductThumb } from "@/components/ProductThumb";
import { MobileActionBar } from "@/components/mobile/MobileActionBar";
import { useCart, type CartDraft } from "@/components/CartProvider";
import { ToastFeedback } from "@/components/Toast";
import { transferHint, type TransferAccount } from "@/components/TransferAccountList";
import { BuyerAccessModal } from "@/components/BuyerAccessModal";
import { OptionCard } from "@/components/buyer/OptionCard";
import { PolicyConsent } from "@/components/buyer/PolicyConsent";
import { QuantityStepper } from "@/components/buyer/QuantityStepper";
import { PageHeader } from "@/components/page";
import { Button, Card, EmptyState, LinkButton, Select } from "@/components/ui";
import { useNavLoading } from "@/hooks/useNavLoading";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cartTotal, discountLabel, promoPricer, promoText } from "@/lib/quantity-promo";
import { imagesOf } from "@/lib/variant-images";

export function CartPageClient({ resumeCheckout = false, switchingAccount = false, buyerProfile }: {
  resumeCheckout?: boolean;
  switchingAccount?: boolean;
  buyerProfile?: { name: string; email: string | null; phone: string | null } | null;
}) {
  const { navigate } = useNavLoading();
  const { carts, activeEventId, setActiveEvent, ready, authenticated, setQuantity, setColor, setSize, removeItem, clearOne, syncCart } = useCart();
  const cart = carts.find((c) => c.salesEventId === activeEventId) ?? null;
  const siblingsSameSeller = cart ? carts.filter((c) => c.sellerId && c.sellerId === cart.sellerId) : [];
  const [paymentMethod, setPaymentMethod] = useState<"GATEWAY" | "MANUAL">("GATEWAY");
  const [gatewayMethod, setGatewayMethod] = useState("");
  const [gatewayMethods, setGatewayMethods] = useState<Array<{ code: string; name: string; fee?: number; imageUrl?: string }>>([]);
  const [gatewayAvailable, setGatewayAvailable] = useState(false);
  const [manualTransferEnabled, setManualTransferEnabled] = useState(true);
  const [paymentAmount, setPaymentAmount] = useState<number | null>(null);
  const [paymentBilling, setPaymentBilling] = useState<{
    billingType: "DOWN_PAYMENT" | "FULL_PAYMENT";
    downPaymentType: "PERCENTAGE" | "FIXED_AMOUNT" | null;
    downPaymentPercentage: number | null;
    downPaymentAmount: number | null;
    totalQuantity: number;
    manualTransfers?: TransferAccount[];
  } | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  // WhatsApp belum terintegrasi — consent dikunci false sampai fitur tersedia.
  const whatsapp = false;
  const [pending, setPending] = useState(false);
  const [groupPending, setGroupPending] = useState(false);
  const [error, setError] = useState("");
  const [showAccessModal, setShowAccessModal] = useState(false);
  const checkoutPanel = useRef<HTMLElement>(null);
  const checkoutKey = useRef<string>("");
  const checkoutCartId = useRef<string>("");
  const total = cart ? cartTotal(cart.items) : 0;
  const originalTotal = cart?.items.reduce((sum, item) => sum + item.price * item.quantity, 0) ?? 0;
  const selectedGatewayMethod = gatewayMethods.find((method) => method.code === gatewayMethod);
  const cartRevision = cart?.items.map((item) => JSON.stringify([item.variantId, item.selectedColor, item.selectedSize, item.quantity])).join("|") ?? "";

  useEffect(() => {
    if (!authenticated || !cart) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPaymentAmount(null);
      setGatewayAvailable(false);
      setGatewayMethods([]);
      try {
        // Ensure the latest local quantity/color write reaches the API before
        // asking it to calculate the payable amount and available methods.
        await syncCart(cart.salesEventId);
        if (cancelled) return;
        const response = await fetch(`/api/cart/payment-methods?salesEventId=${encodeURIComponent(cart.salesEventId)}`);
        if (!response.ok) throw new Error("Metode pembayaran belum dapat dimuat. Silakan coba lagi.");
        const data = await response.json() as {
          amount: number;
          gatewayEnabled: boolean;
          manualTransferEnabled: boolean;
          methods: Array<{ code: string; name: string; fee?: number; imageUrl?: string }>;
          billingType: "DOWN_PAYMENT" | "FULL_PAYMENT";
          downPaymentType: "PERCENTAGE" | "FIXED_AMOUNT" | null;
          downPaymentPercentage: number | null;
          downPaymentAmount: number | null;
          totalQuantity: number;
          manualTransfers?: TransferAccount[];
        };
        if (cancelled) return;
        setPaymentAmount(data.amount);
        setPaymentBilling(data);
        const gatewayUsable = data.gatewayEnabled && data.methods.length > 0;
        setGatewayMethods(data.methods);
        setGatewayAvailable(gatewayUsable);
        setManualTransferEnabled(data.manualTransferEnabled);
        setGatewayMethod((current) =>
          data.methods.some((method) => method.code === current)
            ? current
            : data.methods[0]?.code || "",
        );
        setPaymentMethod((current) => {
          if (current === "MANUAL" && !data.manualTransferEnabled) return "GATEWAY";
          if (current === "GATEWAY" && !gatewayUsable && data.manualTransferEnabled) return "MANUAL";
          return current;
        });
      } catch (reason) {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Metode pembayaran belum dapat dimuat. Silakan coba lagi.");
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [authenticated, cart, cartRevision, syncCart]);

  useEffect(() => {
    if (!authenticated || !resumeCheckout || !cart) return;
    const timer = window.setTimeout(() => checkoutPanel.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    return () => window.clearTimeout(timer);
  }, [authenticated, cart, resumeCheckout]);

  async function checkout() {
    if (!cart) return;
    if (!authenticated) {
      setShowAccessModal(true);
      return;
    }
    if (!accepted) { setConsentMissing(true); return; }
    setPending(true); setError("");
    try {
      await syncCart(cart.salesEventId);
      const keyStorage = `serahin:cart:checkout-key:${cart.salesEventId}`;
      if (checkoutCartId.current !== cart.salesEventId) {
        checkoutCartId.current = cart.salesEventId;
        checkoutKey.current = sessionStorage.getItem(keyStorage) ?? "";
      }
      if (!checkoutKey.current) {
        checkoutKey.current = crypto.randomUUID();
        sessionStorage.setItem(keyStorage, checkoutKey.current);
      }
      const response = await fetch("/api/cart/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkoutKey: checkoutKey.current, salesEventId: cart.salesEventId, paymentMethod, paymentMethodCode: paymentMethod === "GATEWAY" ? gatewayMethod || undefined : undefined, acceptPolicies: accepted, whatsappConsent: whatsapp }),
      });
      const data = await response.json().catch(() => ({ message: "Respons server tidak valid. Silakan coba lagi." })) as { message?: string; paymentUrl?: string | null; tokenAkses?: string; needsConfirm?: boolean; warning?: string; paymentFallback?: boolean };
      if (response.status === 401 || response.status === 403) {
        setPending(false);
        setShowAccessModal(true);
        return;
      }
      if (!response.ok) throw new Error(data.message ?? "Checkout belum berhasil.");
      if (data.needsConfirm) throw new Error(data.warning ?? "Pesanan serupa baru saja dibuat.");
      sessionStorage.removeItem(keyStorage);
      if (data.paymentUrl) window.location.href = data.paymentUrl;
      else if (data.tokenAkses) navigate(`/portal/${data.tokenAkses}${data.paymentFallback ? "?payment=fallback" : ""}`);
      // Server sudah menghapus keranjang ini. Salinan di perangkat ikut dihapus
      // supaya tidak tersinkron ulang dan barang yang sama terpesan dua kali.
      clearOne(cart.salesEventId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Checkout belum berhasil.");
      setPending(false);
    }
  }

  async function payTogether(selectedIds: string[]) {
    if (!authenticated) { setShowAccessModal(true); return; }
    if (!accepted) {
      setConsentMissing(true);
      document.getElementById("persetujuan")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setGroupPending(true); setError("");
    try {
      const response = await fetch("/api/checkout-groups", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salesEventIds: selectedIds, acceptPolicies: true }),
      });
      const data = await response.json().catch(() => ({})) as { message?: string; checkoutGroupId?: string };
      if (response.status === 401 || response.status === 403) { setGroupPending(false); setShowAccessModal(true); return; }
      if (!response.ok || !data.checkoutGroupId) throw new Error(data.message ?? "Pesanan belum berhasil dibuat. Coba lagi.");
      navigate(`/account/checkout-groups/${data.checkoutGroupId}`);
      selectedIds.forEach(clearOne);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pesanan belum berhasil dibuat. Coba lagi.");
      setGroupPending(false);
    }
  }

  if (!ready) return <CartShell><p className="py-16 text-center text-sm font-bold text-sand-500">Memuat keranjang…</p></CartShell>;
  // Keranjang sudah kosong tetapi perpindahan ke halaman pesanan masih berjalan.
  if (!cart && (pending || groupPending)) return <CartShell><p className="py-16 text-center text-sm font-bold text-sand-500">Membuka pesanan…</p></CartShell>;
  if (!carts.length || !cart) return (
    <CartShell>
      <PageHeader title="Keranjang" />
      <Card>
        <EmptyState title="Keranjang masih kosong" description="Pilih produk dari Batch PO yang sedang dibuka." action={<LinkButton href="/catalog">Mulai belanja</LinkButton>} />
      </Card>
    </CartShell>
  );

  const units = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const downPayment = paymentBilling?.billingType === "DOWN_PAYMENT";
  const gatewayDisabled = authenticated && !gatewayAvailable;
  const manualDisabled = authenticated && !manualTransferEnabled;
  const calculating = authenticated && paymentAmount === null;

  return (
    <CartShell>
      <PageHeader title="Keranjang" description={carts.length > 1 ? "Tiap Batch PO dipesan terpisah. Pilih yang ingin dibayar sekarang." : undefined} />

      {carts.length > 1 && (
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Pilih Batch PO">
          <div className="flex w-max gap-1 rounded-full border border-sand-200 bg-white p-1 shadow-sm">
            {carts.map((c) => {
              const active = c.salesEventId === cart.salesEventId;
              return (
                <button key={c.salesEventId} type="button" aria-pressed={active} onClick={() => setActiveEvent(c.salesEventId)} className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-bold transition ${active ? "bg-brand-600 text-white" : "text-sand-600 hover:bg-brand-50 hover:text-brand-700"}`}>
                  {c.eventTitle}
                  <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs leading-4 tabular-nums ${active ? "bg-white/20" : "bg-sand-100"}`}>{c.items.reduce((sum, item) => sum + item.quantity, 0)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start">
        <div className="min-w-0 space-y-5">
          <Card>
            <div className="flex items-start justify-between gap-4 border-b border-sand-100 px-4 py-4 sm:px-5">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-sand-900">{cart.eventTitle}</h2>
                <p className="mt-0.5 text-sm text-sand-500">{cart.sellerName} · PO ditutup {formatTanggal(cart.endsAt)}</p>
              </div>
              <button type="button" onClick={() => clearOne(cart.salesEventId)} className="-my-1.5 min-h-10 shrink-0 text-sm font-bold text-sand-500 hover:text-rose-700">Kosongkan</button>
            </div>
            <ul className="divide-y divide-sand-100">
              {cart.items.map((item) => {
                const price = promoPricer(item, cart.items).priceOf(item.price, item.resellerPrice);
                const promo = promoText(item);
                const image = imagesOf(item.colorImages, item.selectedColor)[0] ?? item.image;
                return (
                  <li key={JSON.stringify([item.variantId, item.selectedColor, item.selectedSize])} className="flex gap-3.5 px-4 py-4 sm:gap-4 sm:px-5">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sand-100 sm:h-24 sm:w-24">
                      <ProductThumb key={image} size={96} src={image} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="sm:flex sm:items-start sm:justify-between sm:gap-4">
                        <h3 className="line-clamp-2 font-bold leading-snug text-sand-900">{item.name}</h3>
                        <p className="mt-1 shrink-0 text-sm sm:mt-0 sm:text-right">
                          <span className="font-extrabold text-brand-700">{formatRupiah(price)}</span>
                          {price < item.price && <span className="ml-1.5 text-sand-400 line-through">{formatRupiah(item.price)}</span>}
                          <span className="text-sand-500"> /unit</span>
                          {price === item.resellerPrice && <span className="block text-xs font-bold text-brand-700">Harga reseller</span>}
                        </p>
                      </div>
                      {(item.colors?.length || item.sizes?.length) ? (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {item.colors?.length ? (
                            <Select aria-label={`Varian ${item.name}`} value={item.selectedColor ?? ""} onChange={(event) => setColor(cart.salesEventId, item.variantId, item.selectedColor, item.selectedSize, event.target.value)} className="min-h-10 w-40 text-sm">
                              <option value="" disabled>Pilih varian</option>
                              {item.colors.map((color) => <option key={color} value={color}>{color}</option>)}
                            </Select>
                          ) : null}
                          {item.sizes?.length ? (
                            <Select aria-label={`Ukuran ${item.name}`} value={item.selectedSize ?? ""} onChange={(event) => setSize(cart.salesEventId, item.variantId, item.selectedColor, item.selectedSize, event.target.value)} className="min-h-10 w-40 text-sm">
                              <option value="" disabled>Pilih ukuran</option>
                              {item.sizes.map((size) => <option key={size} value={size}>Ukuran {size}</option>)}
                            </Select>
                          ) : null}
                        </div>
                      ) : null}
                      {(!item.colors?.length && item.selectedColor) || (!item.sizes?.length && item.selectedSize) ? (
                        <p className="mt-1 text-sm text-sand-500">{[!item.colors?.length && item.selectedColor, !item.sizes?.length && item.selectedSize && `Ukuran ${item.selectedSize}`].filter(Boolean).join(" · ")}</p>
                      ) : null}
                      {promo && price === item.price && <p className="mt-1.5 text-sm leading-5 text-brand-700">Promo: {promo}</p>}
                      {item.invalidReason && <p className="mt-1.5 text-sm font-semibold leading-5 text-rose-700">{item.invalidReason}</p>}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <QuantityStepper value={item.quantity} min={1} label={item.name} onChange={(quantity) => setQuantity(cart.salesEventId, item.variantId, item.selectedColor, item.selectedSize, quantity)} />
                        <button type="button" onClick={() => removeItem(cart.salesEventId, item.variantId, item.selectedColor, item.selectedSize)} className="min-h-10 px-1 text-sm font-bold text-sand-500 hover:text-rose-700">Hapus</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          {siblingsSameSeller.length > 1 && <PayTogetherPanel carts={siblingsSameSeller} pending={groupPending} onSubmit={payTogether} />}
        </div>

        <aside id="checkout" ref={checkoutPanel} aria-labelledby="checkout-title" className="scroll-mt-6 lg:scroll-mt-24 lg:sticky lg:top-[5.5rem]">
          <Card className="!overflow-visible">
            <div className="space-y-5 p-4 sm:p-5">
              <h2 id="checkout-title" className="text-lg font-extrabold text-sand-900">Ringkasan pesanan</h2>
              <dl className="space-y-2 text-sm text-sand-600">
                <div className="flex justify-between gap-4"><dt>Harga {units} barang</dt><dd className="tabular-nums">{formatRupiah(originalTotal)}</dd></div>
                {originalTotal > total && <div className="flex justify-between gap-4 text-brand-700"><dt>{discountLabel(cart.items.map((item) => ({ ...item, unitPrice: promoPricer(item, cart.items).priceOf(item.price, item.resellerPrice) })))}</dt><dd className="tabular-nums">−{formatRupiah(originalTotal - total)}</dd></div>}
                <div className="flex justify-between gap-4 border-t border-sand-100 pt-2 text-base font-extrabold text-sand-900"><dt>Total</dt><dd className="tabular-nums">{formatRupiah(total)}</dd></div>
              </dl>

              {authenticated && buyerProfile ? (
                <div className="flex items-start justify-between gap-3 border-t border-sand-100 pt-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-sand-900">{buyerProfile.name}</p>
                    <p className="mt-0.5 break-words leading-5 text-sand-500">{[buyerProfile.phone, buyerProfile.email ?? "Email belum diisi"].filter(Boolean).join(" · ")}</p>
                  </div>
                  <Link href="/account/profile?callbackUrl=%2Fcart%3Fcheckout%3D1" className="shrink-0 font-bold text-brand-700 hover:underline">Ubah</Link>
                </div>
              ) : null}

              {authenticated && (
                <>
                  <fieldset className="space-y-2 border-t border-sand-100 pt-4">
                    <legend className="float-left mb-2 w-full text-sm font-bold text-sand-900">Cara bayar</legend>
                    <div className="clear-both space-y-2">
                      <OptionCard name="cartPayment" value="GATEWAY" checked={paymentMethod === "GATEWAY"} disabled={gatewayDisabled} onSelect={() => setPaymentMethod("GATEWAY")} title="QRIS atau Virtual Account" description="Langsung terkonfirmasi, tanpa unggah bukti." warning={gatewayDisabled && !calculating ? "Belum tersedia untuk pesanan ini." : undefined}>
                        {gatewayMethods.length > 0 && (
                          <Select aria-label="QRIS atau bank" value={gatewayMethod} onChange={(event) => setGatewayMethod(event.target.value)} className="min-h-10 w-full text-sm">
                            {gatewayMethods.map((method) => <option key={method.code} value={method.code}>{displayGatewayMethod(method.name)}{method.fee ? ` (biaya ${formatRupiah(method.fee)})` : ""}</option>)}
                          </Select>
                        )}
                      </OptionCard>
                      <OptionCard name="cartPayment" value="MANUAL" checked={paymentMethod === "MANUAL"} disabled={manualDisabled} onSelect={() => setPaymentMethod("MANUAL")} title="Transfer manual" description={transferHint(paymentBilling?.manualTransfers)} warning={manualDisabled ? "Seller belum menyediakan rekening." : undefined} />
                    </div>
                  </fieldset>

                  {paymentAmount !== null ? (
                    <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm">
                      <div className="flex items-baseline justify-between gap-4"><span className="font-bold text-sand-800">{downPayment ? "Bayar DP sekarang" : "Bayar sekarang"}</span><strong className="text-lg font-extrabold tabular-nums text-brand-800">{formatRupiah(paymentAmount)}</strong></div>
                      {paymentMethod === "GATEWAY" && selectedGatewayMethod?.fee ? <p className="mt-0.5 text-sand-600">Ditambah biaya {displayGatewayMethod(selectedGatewayMethod.name)} {formatRupiah(selectedGatewayMethod.fee)}.</p> : null}
                      {downPayment && <p className="mt-0.5 leading-5 text-sand-600">{paymentBilling?.downPaymentType === "FIXED_AMOUNT" ? `DP dihitung per unit untuk ${paymentBilling.totalQuantity} unit.` : `DP ${paymentBilling?.downPaymentPercentage ?? 50}% dari harga.`} Sisanya dibayar setelah barang siap.</p>}
                    </div>
                  ) : <p role="status" className="text-sm text-sand-500">Menghitung tagihan…</p>}
                </>
              )}

              {authenticated ? (
                <div id="persetujuan"><PolicyConsent checked={accepted} missing={consentMissing && !accepted} onChange={setAccepted} /></div>
              ) : (
                <p className="rounded-xl bg-sun-50 px-4 py-3 text-sm leading-6 text-sand-800">Masuk sebagai Buyer untuk memilih cara bayar. Isi keranjang tetap tersimpan.</p>
              )}

              <ToastFeedback error={error} info={authenticated && resumeCheckout ? "Anda sudah masuk. Periksa ringkasan, lalu bayar." : undefined} />

              <Button
                type="button"
                className="min-h-12 w-full text-base"
                loading={pending}
                disabled={calculating || cart.items.some((item) => item.eligible === false) || (paymentMethod === "GATEWAY" && gatewayDisabled) || (paymentMethod === "MANUAL" && manualDisabled)}
                onClick={checkout}
              >
                {pending ? "Memproses…" : !authenticated ? "Masuk untuk memesan" : paymentMethod === "GATEWAY" ? "Bayar sekarang" : "Buat pesanan"}
              </Button>
            </div>
          </Card>
        </aside>
      </div>

      {showAccessModal && <BuyerAccessModal callbackUrl="/cart?checkout=1" switchingAccount={switchingAccount} onClose={() => setShowAccessModal(false)} />}
      <MobileActionBar label={`Total ${units} barang`} value={formatRupiah(total)} action="Lanjut bayar" targetId="checkout" />
    </CartShell>
  );
}

function CartShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">{children}</main>;
}

function displayGatewayMethod(name: string) {
  return /^virtual account\s+\d{3}$/i.test(name) ? "Virtual Account" : name;
}

/** v2.4.1 FR-39.5: bayar sekaligus lintas Batch PO (transfer manual, satu
 * bukti) untuk Batch PO yang berasal dari Seller yang sama dengan keranjang aktif. */
function PayTogetherPanel({ carts, pending, onSubmit }: { carts: CartDraft[]; pending: boolean; onSubmit: (salesEventIds: string[]) => void }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(carts.map((c) => c.salesEventId)));
  const total = carts.filter((c) => selected.has(c.salesEventId)).reduce((sum, c) => sum + cartTotal(c.items), 0);
  return (
    <Card>
      <div className="border-b border-sand-100 px-4 py-4 sm:px-5">
        <h2 className="text-base font-extrabold text-sand-900">Bayar beberapa Batch PO sekaligus</h2>
        <p className="mt-0.5 text-sm leading-6 text-sand-500">Semuanya dari {carts[0]?.sellerName}, jadi cukup satu transfer manual dan satu bukti.</p>
      </div>
      <ul className="divide-y divide-sand-100">
        {carts.map((c) => (
          <li key={c.salesEventId}>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 text-sm sm:px-5">
              <input
                type="checkbox"
                checked={selected.has(c.salesEventId)}
                onChange={() => setSelected((current) => {
                  const next = new Set(current);
                  if (next.has(c.salesEventId)) next.delete(c.salesEventId); else next.add(c.salesEventId);
                  return next;
                })}
                className="h-5 w-5 shrink-0 accent-brand-600"
              />
              <span className="min-w-0 flex-1"><span className="block font-bold text-sand-900">{c.eventTitle}</span><span className="text-sand-500">{c.items.reduce((sum, item) => sum + item.quantity, 0)} barang</span></span>
              <span className="font-bold tabular-nums text-sand-900">{formatRupiah(cartTotal(c.items))}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-100 px-4 py-4 sm:px-5">
        <p className="text-sm text-sand-500">{selected.size < 2 ? "Pilih minimal dua Batch PO." : <>Total <strong className="text-base text-sand-900">{formatRupiah(total)}</strong></>}</p>
        <Button type="button" variant="secondary" loading={pending} disabled={selected.size < 2} onClick={() => onSubmit([...selected])}>{pending ? "Memproses…" : "Bayar sekaligus"}</Button>
      </div>
    </Card>
  );
}
