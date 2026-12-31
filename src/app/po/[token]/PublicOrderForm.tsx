"use client";

import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, Card, EmptyState, Field, FormError, Select, Textarea } from "@/components/ui";
import { Notice } from "@/components/page";
import { OptionCard } from "@/components/buyer/OptionCard";
import { PolicyConsent } from "@/components/buyer/PolicyConsent";
import { QuantityStepper } from "@/components/buyer/QuantityStepper";
import { UnitPrice } from "@/components/buyer/UnitPrice";
import { SHOP_SEARCH_INPUT, SHOP_SELECT, ShopFilterRow } from "@/components/buyer/ShopFilterRow";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { ProductImage } from "@/components/ProductImage";
import { ProductThumb } from "@/components/ProductThumb";
import { VariantThumbs } from "@/components/buyer/VariantThumbs";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { formatRupiah } from "@/lib/format";
import { createPublicOrder } from "../actions";
import type { PublicOrderState } from "../constants";
import { publicSite } from "@/lib/public-site";
import { BuyerAccessModal } from "@/components/BuyerAccessModal";
import { TransferAccountList } from "@/components/TransferAccountList";
import { GatewayMethodSelect } from "@/components/GatewayMethodSelect";
import { CheckoutSheet } from "./CheckoutSheet";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS } from "@/lib/catalog-cards";
import { computeDownPaymentTarget } from "@/lib/billing";
import { discountLabel, pickPricing, promoCanWin, promoPricer, promoText, type PromoRule } from "@/lib/quantity-promo";
import { METODE_PENGIRIMAN_LABEL } from "@/lib/domain";
import { galleryOf, imagesOf, type VariantImages } from "@/lib/variant-images";
import type { MetodePengiriman } from "@/lib/types";

export type PublicVariantOption = {
  id: string;
  productSlug?: string | null;
  namaVarian: string;
  sisa: number;
  harga: number;
  /** Harga khusus bila Buyer yang masuk adalah reseller aktif toko ini. */
  hargaReseller?: number | null;
  promoMinQuantity?: number | null;
  promoRules?: PromoRule[] | null;
  promoDiscountPerUnit?: number | null;
  gambarUrl?: string | null;
  images?: string[];
  /** Pilihan varian: warna, motif, atau model. */
  warna?: string[];
  gambarWarna?: VariantImages;
  ukuranPilihan?: string[];
  kategori?: string | null;
  label?: string | null;
  ukuran?: string | null;
  material?: string | null;
  sku?: string | null;
  deskripsi?: string | null;
  // DP kustom Produk (v2.3.7 §3.18) — null berarti ikuti DP Batch PO (props
  // dpTipe/dpPercent/dpNominal di bawah).
  dpTipe?: "PERSEN" | "NOMINAL" | null;
  dpPercent?: number | null;
  dpNominal?: number | null;
  /** Jumlah unit terjual — dasar urutan default "populer duluan" (v2.3.7 §3.20). */
  terjual?: number;
};

type CatalogSortMode = "default" | "name" | "price_asc" | "price_desc";

const draftExpiresAt = () => Date.now() + 24 * 60 * 60 * 1000;
const draftIsExpired = (value?: number) => !value || value < Date.now();

function getCategory(value?: string | null) {
  const category = value?.trim();
  return category && category.toLowerCase() !== "others" ? category : "Others";
}

export function PublicOrderForm({
  formToken,
  variants,
  gatewayEnabled = false,
  manualTransferEnabled = false,
  manualTransfer,
  manualTransfers,
  linkCheckoutShopee,
  nominalCheckoutShopee,
  paymentScheme = "DP_PELUNASAN",
  dpTipe = "PERSEN",
  dpPercent = 50,
  dpNominal = null,
  orderingDisabled = false,
  unavailableMessage,
  checkoutSource = "CAMPAIGN_LINK",
  buyerAuthenticated = false,
  switchingAccount = false,
  buyerProfile,
  resumeCheckout = false,
}: {
  formToken: string;
  variants: PublicVariantOption[];
  gatewayEnabled?: boolean;
  manualTransferEnabled?: boolean;
  manualTransfer?: {
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
  manualTransfers?: {
    id: string;
    accountType: "BANK" | "EWALLET";
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    isPrimary: boolean;
  }[];
  linkCheckoutShopee?: string | null;
  nominalCheckoutShopee?: number | null;
  paymentScheme?: "DP_PELUNASAN" | "LUNAS";
  dpTipe?: "PERSEN" | "NOMINAL";
  dpPercent?: number | null;
  dpNominal?: number | null;
  orderingDisabled?: boolean;
  unavailableMessage?: string;
  checkoutSource?: "CAMPAIGN_LINK" | "HOME_CATALOG";
  buyerAuthenticated?: boolean;
  switchingAccount?: boolean;
  buyerProfile?: { name: string; email: string | null; phone: string | null } | null;
  resumeCheckout?: boolean;
}) {
  const action = withUploadGuard(createPublicOrder.bind(null, formToken));
  const [state, formAction, pending] = useActionState<PublicOrderState, FormData>(
    action,
    undefined,
  );
  const checkoutKey = useRef("");
  const [acceptPolicies, setAcceptPolicies] = useState(false);
  // v2.1 — kanal pembayaran. Default "otomatis" bila gateway aktif.
  const [metodeBayar, setMetodeBayar] = useState<"GATEWAY" | "MANUAL">(
    gatewayEnabled ? "GATEWAY" : "MANUAL",
  );
  const gateway = gatewayEnabled && metodeBayar === "GATEWAY";
  const paymentUnavailable = gateway ? !gatewayEnabled : !manualTransferEnabled;
  // Pilihan pengiriman (Checkout Shopee / Manual by Ekspedisi) hanya untuk
  // skema Lunas langsung — skema DP/Pelunasan memilih metode pengiriman
  // belakangan di portal saat tahap pelunasan.
  const shopeeAvailable =
    paymentScheme === "LUNAS" && Boolean(linkCheckoutShopee && nominalCheckoutShopee);
  const [metode, setMetode] = useState<MetodePengiriman | "">("");
  const [alamat, setAlamat] = useState("");
  const includeShopee = paymentScheme === "LUNAS" && metode === "SHOPEE";
  const displayedAccounts = manualTransfers?.length
    ? manualTransfers
    : manualTransfer
      ? [{
          id: manualTransfer.accountNumber,
          accountType: "BANK" as const,
          bankName: manualTransfer.bankName,
          accountNumber: manualTransfer.accountNumber,
          accountHolderName: manualTransfer.accountHolderName,
          isPrimary: true,
        }]
      : [];
  const [qty, setQty] = useState<Record<string, number>>({});
  // Kuantitas per varian+warna — satu varian dengan beberapa warna kini bisa
  // punya beberapa baris sekaligus dalam satu pesanan (v2.3.7 FR-37.14/37.15),
  // mis. Merah 2 + Kuning 1. Varian tanpa opsi warna tetap memakai `qty`.
  const [colorQty, setColorQty] = useState<Record<string, Record<string, number>>>({});
  const [sizeQty, setSizeQty] = useState<Record<string, Record<string, number>>>({});
  const [pickedOption, setPickedOption] = useState<Record<string, string>>({});
  const [variantImageIndex, setVariantImageIndex] = useState<Record<string, number>>({});
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("Semua");
  const [catalogSort, setCatalogSort] = useState<CatalogSortMode>("default");
  const [catalogPage, setCatalogPage] = useState(1);
  const [preview, setPreview] = useState<{
    images: string[];
    title: string;
    start: number;
  } | null>(null);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const catalogEnd = useRef<HTMLDivElement>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);
  // Produk berwarna dipilih lewat modal (bukan inline di card) supaya
  // steppernya lega di layar mobile yang sempit — card cuma tampilkan
  // ringkasan + tombol "Pilih varian".
  const [colorModalFor, setColorModalFor] = useState<string | null>(null);
  const colorModalVariant = variants.find((v) => v.id === colorModalFor) ?? null;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(`serahin:checkout:${formToken}`);
        if (!raw) return;
        const draft = JSON.parse(raw) as {
          expiresAt?: number;
          qty?: Record<string, number>;
          colorQty?: Record<string, Record<string, number>>;
          sizeQty?: Record<string, Record<string, number>>;
          colors?: Record<string, string>; // draft lama (satu warna per varian)
        };
        if (draftIsExpired(draft.expiresAt)) {
          localStorage.removeItem(`serahin:checkout:${formToken}`);
          return;
        }
        if (draft.qty) setQty(draft.qty);
        if (draft.colorQty) setColorQty(draft.colorQty);
        else if (draft.colors) {
          // Migrasi draft lama: satu warna+qty per varian → colorQty.
          const migrated: Record<string, Record<string, number>> = {};
          for (const [variantId, warna] of Object.entries(draft.colors)) {
            const q = draft.qty?.[variantId];
            if (warna && q) migrated[variantId] = { [warna]: q };
          }
          setColorQty(migrated);
        }
        if (draft.sizeQty) setSizeQty(draft.sizeQty);
      } catch { localStorage.removeItem(`serahin:checkout:${formToken}`); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [formToken]);

  // Hasil server (galat, konfirmasi kuota/duplikat) ditampilkan di panel checkout.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state?.error || state?.warning) setCheckoutOpen(true);
  }

  const setQ = (id: string, value: number) =>
    setQty((current) => ({ ...current, [id]: Math.max(0, value) }));
  /** Total kuantitas suatu varian, gabungan seluruh baris warna bila ada. */
  const variantTotalQty = (v: PublicVariantOption) =>
    v.ukuranPilihan?.length
      ? Object.values(sizeQty[v.id] ?? {}).reduce((sum, n) => sum + n, 0)
      : v.warna?.length
        ? Object.values(colorQty[v.id] ?? {}).reduce((sum, n) => sum + n, 0)
        : qty[v.id] ?? 0;
  const setSizeQ = (v: PublicVariantOption, warna: string, ukuran: string, value: number) =>
    setSizeQty((current) => {
      const forVariant = { ...(current[v.id] ?? {}) };
      const key = JSON.stringify([warna, ukuran]);
      const othersTotal = Object.entries(forVariant).reduce((sum, [other, q]) => sum + (other === key ? 0 : q), 0);
      forVariant[key] = Math.max(0, Math.min(value, v.sisa - othersTotal));
      return { ...current, [v.id]: forVariant };
    });
  function renderSizeRows(v: PublicVariantOption, disabled: boolean) {
    if (!v.ukuranPilihan?.length) return null;
    const colors = v.warna?.length ? v.warna : [""];
    return <div className="space-y-4">
      {colors.map((warna) => <div key={warna || "no-color"}>
        {warna && <div className="mb-2 flex items-center gap-3">{optionPhoto(v, warna)}<p className="min-w-0 break-words text-sm font-bold text-sand-900">{warna}</p></div>}
        <div className="grid grid-cols-2 gap-2">
          {v.ukuranPilihan!.map((ukuran) => {
            const key = JSON.stringify([warna, ukuran]);
            const count = sizeQty[v.id]?.[key] ?? 0;
            return <div key={ukuran} className="rounded-xl border border-sand-200 p-2.5">
              <p className="mb-2 text-center text-sm font-bold text-sand-700">{ukuran}</p>
              <QuantityStepper wide value={count} label={[v.namaVarian, warna, `ukuran ${ukuran}`].filter(Boolean).join(" ")} disabled={disabled} max={count + Math.max(0, v.sisa - variantTotalQty(v))} onChange={(next) => setSizeQ(v, warna, ukuran, next)} />
            </div>;
          })}
        </div>
      </div>)}
    </div>;
  }
  const setColorQ = (v: PublicVariantOption, warna: string, value: number) =>
    setColorQty((current) => {
      const forVariant = { ...(current[v.id] ?? {}) };
      const othersTotal = Object.entries(forVariant).reduce(
        (sum, [c, q]) => (c === warna ? sum : sum + q),
        0,
      );
      const max = Math.max(0, v.sisa - othersTotal);
      forVariant[warna] = Math.max(0, Math.min(value, max));
      return { ...current, [v.id]: forVariant };
    });
  /** Foto varian di modal pilihan; ditekan untuk memperbesar. */
  function optionPhoto(v: PublicVariantOption, warna: string) {
    const own = imagesOf(v.gambarWarna, warna);
    if (!own.length) return null;
    return (
      <button type="button" onClick={() => setPreview({ images: own, title: `${v.namaVarian}, ${warna}`, start: 0 })} aria-label={`Perbesar foto ${warna}`} className="shrink-0">
        <ProductThumb src={own[0]} size={56} className="h-14 w-14 rounded-xl object-cover" />
      </button>
    );
  }
  /** Daftar stepper per varian — dipakai di dalam modal "Pilih varian". */
  function renderColorRows(v: PublicVariantOption, disabled: boolean) {
    if (!v.warna?.length) return null;
    return (
      <div className="space-y-2">
        {v.warna.map((warna) => {
          const warnaJumlah = colorQty[v.id]?.[warna] ?? 0;
          const othersTotal = variantTotalQty(v) - warnaJumlah;
          const maxForColor = Math.max(0, v.sisa - othersTotal);
          return (
            <div key={warna} className="flex items-center justify-between gap-3 py-1">
              <span className="flex min-w-0 items-center gap-3">{optionPhoto(v, warna)}<span className="min-w-0 break-words text-sm font-bold text-sand-800">{warna}</span></span>
              <QuantityStepper value={warnaJumlah} label={`${v.namaVarian} ${warna}`} disabled={disabled} max={maxForColor} onChange={(next) => setColorQ(v, warna, next)} />
            </div>
          );
        })}
      </div>
    );
  }
  // Baris keranjang — satu baris per varian (tanpa warna) atau per
  // kombinasi varian+warna (v2.3.7 FR-37.14/37.15), sumber kebenaran untuk
  // ringkasan, payload `items`, dan total harga.
  const rows = variants.flatMap((v) => {
    if (v.ukuranPilihan?.length) {
      return Object.entries(sizeQty[v.id] ?? {})
        .filter(([, q]) => q > 0)
        .map(([key, q]) => {
          const [warna, ukuran] = JSON.parse(key) as [string, string];
          return { variantId: v.id, namaVarian: v.namaVarian, harga: v.harga, ...pickPricing(v), jumlah: q, warna: warna || undefined, ukuran, dpTipe: v.dpTipe, dpPercent: v.dpPercent, dpNominal: v.dpNominal };
        });
    }
    if (v.warna?.length) {
      return Object.entries(colorQty[v.id] ?? {})
        .filter(([, q]) => q > 0)
        .map(([warna, q]) => ({ variantId: v.id, namaVarian: v.namaVarian, harga: v.harga, ...pickPricing(v), jumlah: q, warna: warna as string | undefined, ukuran: undefined as string | undefined, dpTipe: v.dpTipe, dpPercent: v.dpPercent, dpNominal: v.dpNominal }));
    }
    const q = qty[v.id] ?? 0;
    return q > 0 ? [{ variantId: v.id, namaVarian: v.namaVarian, harga: v.harga, ...pickPricing(v), jumlah: q, warna: undefined as string | undefined, ukuran: undefined as string | undefined, dpTipe: v.dpTipe, dpPercent: v.dpPercent, dpNominal: v.dpNominal }] : [];
  });
  const items = rows.map((r) => ({
    variantId: r.variantId,
    jumlah: r.jumlah,
    expectedHarga: r.harga,
    expectedHargaReseller: r.resellerPrice ?? undefined,
    warna: r.warna,
    ukuran: r.ukuran,
  }));
  const { priceOf } = promoPricer(rows[0], rows.map((row) => ({ price: row.harga, quantity: row.jumlah })));
  const discountedPrice = (row: typeof rows[number]) => priceOf(row.harga, row.resellerPrice);
  const total = rows.reduce((sum, r) => sum + discountedPrice(r) * r.jumlah, 0);
  const originalTotal = rows.reduce((sum, r) => sum + r.harga * r.jumlah, 0);
  const dpTarget = paymentScheme === "DP_PELUNASAN"
    ? computeDownPaymentTarget(
        rows.map((r) => ({ hargaSaatPesan: discountedPrice(r), jumlah: r.jumlah, dpTipe: r.dpTipe, dpPercent: r.dpPercent, dpNominal: r.dpNominal })),
        dpTipe,
        dpPercent,
        dpNominal,
      )
    : total;
  const payNowLabel = paymentScheme === "DP_PELUNASAN" ? "Bayar DP sekarang" : "Bayar sekarang";
  const jumlahItem = rows.reduce((sum, r) => sum + r.jumlah, 0);
  const shopeeAmount =
    includeShopee && !gateway
      ? Math.min(dpTarget, Math.round((nominalCheckoutShopee ?? 0) * jumlahItem))
      : 0;
  const bankAmount = dpTarget - shopeeAmount;
  // Nominal yang ditagih ke Buyer (transfer bank) — dikurangi porsi Shopee
  // saat metode pengiriman Checkout Shopee dipilih. Manual by Ekspedisi tidak
  // berubah (bankAmount === dpTarget karena shopeeAmount 0).
  const jumlahBayar = String(bankAmount);
  const adaItem = items.length > 0;
  // Kembali dari halaman masuk: lanjutkan langsung ke checkout.
  const [resumed, setResumed] = useState(false);
  if (buyerAuthenticated && resumeCheckout && adaItem && !resumed) {
    setResumed(true);
    setCheckoutOpen(true);
  }
  // DP kustom per Produk (v2.3.7 §3.18) — bila ada baris yang memakai DP
  // sendiri (beda dari DP Batch PO), aturan singkat tidak lagi satu
  // persen/nominal seragam untuk seluruh keranjang.
  const adaDpKustom = rows.some((r) => r.dpTipe != null);
  const paymentRule = paymentScheme === "LUNAS"
    ? includeShopee && shopeeAmount > 0
      ? `Total ${formatRupiah(dpTarget)}: ${formatRupiah(shopeeAmount)} dibayar di Shopee, sisanya di sini.`
      : "Dibayar penuh sekarang."
    : adaDpKustom
      ? "Sebagian produk memakai DP khusus. Sisanya dibayar setelah barang siap."
      : dpTipe === "NOMINAL"
        ? `DP ${formatRupiah(dpNominal ?? 0)} per unit, atau 50% untuk produk yang harganya di bawah itu. Sisanya dibayar setelah barang siap.`
        : `DP ${dpPercent ?? 50}% dari harga. Sisanya dibayar setelah barang siap.`;
  const categoryOptions = useMemo(() => {
    const categories = new Map<string, string>();
    variants.forEach((variant) => {
      const category = getCategory(variant.kategori);
      const key = category.toLocaleLowerCase("id-ID");
      if (!categories.has(key)) categories.set(key, category);
    });

    return Array.from(categories.values()).sort((a, b) => {
      if (a === "Others") return 1;
      if (b === "Others") return -1;
      return a.localeCompare(b, "id-ID");
    });
  }, [variants]);
  const filteredVariants = useMemo(() => {
    const query = catalogSearch.trim().toLocaleLowerCase("id-ID");

    return variants.filter((variant) => {
      const category = getCategory(variant.kategori);
      if (
        catalogCategory !== "Semua" &&
        category.toLocaleLowerCase("id-ID") !== catalogCategory.toLocaleLowerCase("id-ID")
      ) {
        return false;
      }
      if (!query) return true;

      return variant.namaVarian.toLocaleLowerCase("id-ID").includes(query);
    });
  }, [catalogCategory, catalogSearch, variants]);
  // "Default" mempertahankan urutan dari backend (populer-duluan bila tidak
  // ada Produk berlabel di Batch PO ini, lihat FR-37.70); Nama/Harga
  // mengurutkan ulang di klien karena seluruh data sudah dimuat penuh.
  const sortedVariants = useMemo(() => {
    if (catalogSort === "default") return filteredVariants;
    const copy = [...filteredVariants];
    if (catalogSort === "name") copy.sort((a, b) => a.namaVarian.localeCompare(b.namaVarian, "id-ID"));
    else if (catalogSort === "price_asc") copy.sort((a, b) => (a.hargaReseller ?? a.harga) - (b.hargaReseller ?? b.harga));
    else if (catalogSort === "price_desc") copy.sort((a, b) => (b.hargaReseller ?? b.harga) - (a.hargaReseller ?? a.harga));
    return copy;
  }, [filteredVariants, catalogSort]);
  const totalCatalogPages = Math.max(1, Math.ceil(sortedVariants.length / CATALOG_PAGE_SIZE));
  const currentCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const visibleVariants = sortedVariants.slice(0, currentCatalogPage * CATALOG_PAGE_SIZE);
  const moreVariants = currentCatalogPage < totalCatalogPages;

  // Infinite scroll: seluruh varian sudah ada di klien, cukup tampilkan bertahap.
  useEffect(() => {
    if (!moreVariants || !catalogEnd.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setCatalogPage(currentCatalogPage + 1); },
      { rootMargin: "0px 0px 400px 0px" },
    );
    observer.observe(catalogEnd.current);
    return () => observer.disconnect();
  }, [currentCatalogPage, moreVariants]);

  function changeCatalogSearch(value: string) {
    setCatalogSearch(value);
    setCatalogPage(1);
  }

  function changeCatalogSort(value: CatalogSortMode) {
    setCatalogSort(value);
    setCatalogPage(1);
  }

  function changeCatalogCategory(value: string) {
    setCatalogCategory(value);
    setCatalogPage(1);
  }

  function slideVariantImage(variantId: string, imageCount: number, direction: -1 | 1) {
    setVariantImageIndex((current) => {
      const activeIndex = current[variantId] ?? 0;
      return {
        ...current,
        [variantId]: (activeIndex + direction + imageCount) % imageCount,
      };
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (orderingDisabled) return;
    if (!buyerAuthenticated) {
      persistDraft();
      setShowAccessModal(true);
      return;
    }
    if (!gateway && paymentScheme === "LUNAS" && shopeeAvailable) {
      if (!metode) return;
      if (metode === "EKSPEDISI" && !alamat.trim()) return;
    }
    const fd = new FormData(e.currentTarget);
    fd.set("cart", JSON.stringify(items));
    fd.set("jumlahBayar", jumlahBayar);
    fd.set("metodeBayar", gateway ? "GATEWAY" : "MANUAL");
    fd.set("checkoutSource", checkoutSource);
    if (!gateway && includeShopee) fd.set("includeShopee", "1");
    if (!gateway && metode) {
      fd.set("metodePengiriman", metode);
      fd.set("alamatPengiriman", metode === "EKSPEDISI" ? alamat.trim() : "");
    }
    if (!checkoutKey.current) checkoutKey.current = window.crypto.randomUUID();
    fd.set("checkoutKey", checkoutKey.current);
    persistDraft();
    startTransition(() => formAction(fd));
  }

  function persistDraft() {
    localStorage.setItem(`serahin:checkout:${formToken}`, JSON.stringify({ qty, colorQty, sizeQty, expiresAt: draftExpiresAt() }));
  }

  function openCheckout() {
    persistDraft();
    setCheckoutOpen(true);
  }

  function askToLogin() {
    persistDraft();
    setShowAccessModal(true);
  }

  function clearCart() {
    setQty({});
    setColorQty({});
    setSizeQty({});
    localStorage.removeItem(`serahin:checkout:${formToken}`);
    setCheckoutOpen(false);
  }

  function changeRow(row: typeof rows[number], jumlah: number) {
    const variant = variants.find((v) => v.id === row.variantId);
    if (!variant) return;
    if (row.ukuran !== undefined) setSizeQ(variant, row.warna ?? "", row.ukuran, jumlah);
    else if (row.warna !== undefined) setColorQ(variant, row.warna, jumlah);
    else setQ(variant.id, Math.min(variant.sisa, jumlah));
  }

  const rowIsFull = (row: typeof rows[number]) => {
    const variant = variants.find((v) => v.id === row.variantId);
    return !variant || variantTotalQty(variant) >= variant.sisa;
  };

  const promo = variants.filter((variant) => promoCanWin({ price: variant.harga, ...pickPricing(variant) })).map((variant) => promoText(variant)).find(Boolean);
  const hasResellerPrice = variants.some((variant) => variant.hargaReseller != null);
  const filterActive = (catalogCategory !== "Semua" ? 1 : 0) + (catalogSort !== "default" ? 1 : 0);
  const needsShipping = !gateway && paymentScheme === "LUNAS" && shopeeAvailable && (!metode || (metode === "EKSPEDISI" && !alamat.trim()));

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="checkoutSource" value={checkoutSource} />
      <input type="hidden" name="policyVersion" value={publicSite.policyVersion} />
      <input
        type="hidden"
        name="whatsappConsentVersion"
        value={publicSite.whatsappConsentVersion}
      />
      <p className="sr-only" aria-live="polite">
        Keranjang berisi {jumlahItem} barang dengan total {formatRupiah(total)}.
      </p>

      {state?.needsConfirm && <input type="hidden" name="confirmDuplikat" value="1" />}
      {state?.needsCartConfirm && <input type="hidden" name="confirmPerubahanKuota" value="1" />}
      {unavailableMessage && <Notice tone="warn">{unavailableMessage}</Notice>}

      <section aria-labelledby="catalog-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="catalog-heading" className="text-lg font-extrabold tracking-tight text-sand-900">Pilih produk</h2>
          <p className="text-sm text-sand-500" aria-live="polite">{filteredVariants.length === variants.length ? `${variants.length} produk` : `${filteredVariants.length} dari ${variants.length} produk`}</p>
        </div>
        {promo && !orderingDisabled && <p className="rounded-xl bg-sun-100 px-4 py-2.5 text-sm font-semibold leading-6 text-sand-900">Promo Batch PO ini: {promo}.{hasResellerPrice && " Tidak digabung dengan harga reseller: tiap produk memakai harga yang paling murah."}</p>}

        {variants.length > 4 && (
          <ShopFilterRow
            active={filterActive}
            label={categoryOptions.length > 1 ? "Filter" : "Urutkan"}
            search={<input type="search" value={catalogSearch} onChange={(event) => changeCatalogSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} placeholder="Cari nama produk" aria-label="Cari produk" className={SHOP_SEARCH_INPUT} />}
          >
            {categoryOptions.length > 1 && (
              <Select value={catalogCategory} onChange={(event) => changeCatalogCategory(event.target.value)} aria-label="Kategori" className={SHOP_SELECT}>
                <option value="Semua">Semua kategori</option>
                {categoryOptions.map((category) => <option key={category} value={category}>{category === "Others" ? "Lainnya" : category}</option>)}
              </Select>
            )}
            <Select value={catalogSort} onChange={(event) => changeCatalogSort(event.target.value as CatalogSortMode)} aria-label="Urutkan" className={SHOP_SELECT}>
              {CATALOG_SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
          </ShopFilterRow>
        )}

        {visibleVariants.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visibleVariants.map((v) => {
              const habis = v.sisa <= 0;
              const disabled = orderingDisabled || habis;
              const jumlah = variantTotalQty(v);
              const picked = pickedOption[v.id];
              const images = galleryOf(v.images, v.gambarWarna, picked);
              const activeImageIndex = images.length ? Math.min(variantImageIndex[v.id] ?? 0, images.length - 1) : 0;
              const gambarUtama = images[activeImageIndex] ?? v.gambarUrl;
              const meta = [!v.ukuranPilihan?.length && v.ukuran && `Ukuran ${v.ukuran}`, v.material, v.sku && `SKU ${v.sku}`].filter(Boolean).join(" · ");
              const optionLabel = [v.warna?.length && "varian", v.ukuranPilihan?.length && "ukuran"].filter(Boolean).join(" & ");

              return (
                <article key={v.id} className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition ${jumlah > 0 ? "border-brand-600 ring-1 ring-brand-600" : "border-sand-200"}`}>
                  <div className={`relative aspect-square bg-sand-100 ${habis ? "opacity-60" : ""}`}>
                    {images.length ? (
                      <button type="button" onClick={() => setPreview({ images, title: v.namaVarian, start: activeImageIndex })} className="block h-full w-full" aria-label={`Perbesar gambar ${activeImageIndex + 1} ${v.namaVarian}`}>
                        <ProductImage key={gambarUtama} src={gambarUtama} alt={`${v.namaVarian} gambar ${activeImageIndex + 1}`} className="h-full w-full object-cover" iconClassName="h-12 w-12" />
                      </button>
                    ) : (
                      <ProductImage src={gambarUtama} alt={v.namaVarian} className="h-full w-full object-cover" iconClassName="h-12 w-12" />
                    )}
                    {v.label && <span className="pointer-events-none absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-sun-300 px-2.5 py-1 text-xs font-bold text-sand-900">{v.label}</span>}
                    {images.length > 1 && (
                      <>
                        <ImageArrow direction="prev" label={`Gambar sebelumnya ${v.namaVarian}`} onClick={() => slideVariantImage(v.id, images.length, -1)} />
                        <ImageArrow direction="next" label={`Gambar berikutnya ${v.namaVarian}`} onClick={() => slideVariantImage(v.id, images.length, 1)} />
                      </>
                    )}
                    {(picked || images.length > 1) && (
                      <span role="status" aria-label={[picked, images.length > 1 && `gambar ${activeImageIndex + 1} dari ${images.length}`].filter(Boolean).join(", ")} className="pointer-events-none absolute bottom-2 left-1/2 max-w-[calc(100%-1rem)] -translate-x-1/2 truncate rounded-full bg-sand-900/60 px-2 py-0.5 text-xs font-bold tabular-nums text-white">{[picked, images.length > 1 && `${activeImageIndex + 1}/${images.length}`].filter(Boolean).join(" · ")}</span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <VariantThumbs product={v.namaVarian} names={v.warna} images={v.gambarWarna} selected={picked} onSelect={(name) => { setPickedOption((current) => ({ ...current, [v.id]: name })); setVariantImageIndex((current) => ({ ...current, [v.id]: 0 })); }} />
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-sand-900 sm:text-base">{v.namaVarian}</h3>
                    <UnitPrice price={v.harga} resellerPrice={v.hargaReseller} />
                    {paymentScheme === "DP_PELUNASAN" && v.dpTipe != null && <p className="mt-0.5 text-xs font-semibold text-sand-600">DP {v.dpTipe === "NOMINAL" ? formatRupiah(v.dpNominal ?? 0) : `${v.dpPercent ?? 50}%`}</p>}
                    <p className={`mt-1 text-xs ${habis ? "font-bold text-rose-700" : v.sisa <= 10 ? "font-bold text-accent-700" : "text-sand-500"}`}>{habis ? "Kuota habis" : `Sisa ${v.sisa}`}</p>
                    {meta && <p className="mt-1.5 break-words text-xs leading-5 text-sand-500">{meta}</p>}
                    {v.deskripsi && <p className="mt-1 line-clamp-2 text-xs leading-5 text-sand-600">{v.deskripsi}</p>}

                    <div className="mt-auto pt-3">
                      {optionLabel ? (
                        <Button type="button" variant={jumlah > 0 ? "secondary" : "primary"} onClick={() => setColorModalFor(v.id)} disabled={disabled} className="min-h-11 w-full !whitespace-normal leading-tight">{jumlah > 0 ? `${jumlah} dipilih · Ubah` : `Pilih ${optionLabel}`}</Button>
                      ) : jumlah > 0 ? (
                        <QuantityStepper wide value={jumlah} label={v.namaVarian} disabled={disabled} max={v.sisa} onChange={(next) => setQ(v.id, Math.min(v.sisa, next))} />
                      ) : (
                        <Button type="button" onClick={() => setQ(v.id, 1)} disabled={disabled} aria-label={`Tambah ${v.namaVarian}`} className="min-h-11 w-full">Tambah</Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Card><EmptyState title="Tidak ada produk yang cocok" description="Coba kata lain atau pilih semua kategori." action={<Button type="button" variant="secondary" onClick={() => { changeCatalogSearch(""); changeCatalogCategory("Semua"); }}>Hapus filter</Button>} /></Card>
        )}

        {moreVariants && (
          <div ref={catalogEnd} className="flex justify-center pt-4">
            <Button type="button" variant="secondary" onClick={() => setCatalogPage(currentCatalogPage + 1)}>Muat lebih banyak</Button>
          </div>
        )}
      </section>

      {adaItem && !orderingDisabled && (
        <div className="fixed inset-x-0 bottom-0 z-40 !m-0 border-t border-sand-200 bg-white/95 px-4 pt-3 shadow-lg backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 sm:px-2">
            <p className="text-sm text-sand-600">{jumlahItem} barang<strong className="block text-lg font-extrabold leading-tight text-sand-900">{formatRupiah(total)}</strong></p>
            <Button type="button" className="min-h-12 px-6 text-base" onClick={openCheckout}>Konfirmasi &amp; bayar</Button>
          </div>
        </div>
      )}

      <CheckoutSheet
        open={checkoutOpen}
        paused={showAccessModal}
        title="Konfirmasi dan bayar"
        onClose={closeCheckout}
        footer={!adaItem ? (
          <Button type="button" variant="secondary" className="min-h-12 w-full" onClick={closeCheckout}>Pilih produk</Button>
        ) : (
          <>
            {(state?.needsConfirm || state?.needsCartConfirm) && state.warning && (
              <p role="alert" className="mb-3 rounded-xl bg-sun-100 px-4 py-3 text-sm font-semibold leading-6 text-sand-900">{state.warning}</p>
            )}
            <div className="mb-2.5 flex items-baseline justify-between gap-4">
              <span className="text-sm font-bold text-sand-600">{payNowLabel}</span>
              <span className="text-xl font-extrabold tabular-nums text-brand-700">{formatRupiah(bankAmount)}</span>
            </div>
            {buyerAuthenticated ? (
              <>
                <Button type="submit" className="min-h-12 w-full text-base" loading={pending} disabled={orderingDisabled || !adaItem || paymentUnavailable || needsShipping}>
                  {state?.needsConfirm || state?.needsCartConfirm ? "Ya, lanjutkan" : gateway ? "Bayar sekarang" : "Kirim pesanan"}
                </Button>
                {needsShipping && <p className="mt-2 text-center text-sm text-sand-500">{metode ? "Isi alamat pengiriman dulu." : "Pilih cara pengiriman dulu."}</p>}
              </>
            ) : (
              <Button type="button" className="min-h-12 w-full text-base" onClick={askToLogin} disabled={orderingDisabled}>Masuk untuk memesan</Button>
            )}
          </>
        )}
      >
        {state?.error && <FormError message={state.error} />}

        <section aria-labelledby="summary-heading">
          <div className="flex items-center justify-between gap-3">
            <h3 id="summary-heading" className="text-sm font-bold text-sand-900">Pesanan Anda</h3>
            {adaItem && <button type="button" onClick={clearCart} className="min-h-10 text-sm font-bold text-sand-500 hover:text-rose-700">Kosongkan</button>}
          </div>
          {adaItem ? (
            <ul className="divide-y divide-sand-100 border-y border-sand-100">
              {rows.map((r) => {
                const label = [r.namaVarian, r.warna, r.ukuran && `ukuran ${r.ukuran}`].filter(Boolean).join(", ");
                return (
                  <li key={JSON.stringify([r.variantId, r.warna, r.ukuran])} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-bold text-sand-900">{r.namaVarian}</p>
                      {(r.warna || r.ukuran) && <p className="text-sand-500">{[r.warna, r.ukuran && `Ukuran ${r.ukuran}`].filter(Boolean).join(" · ")}</p>}
                      <p className="mt-0.5 tabular-nums text-sand-600">{formatRupiah(discountedPrice(r) * r.jumlah)}</p>
                    </div>
                    <QuantityStepper value={r.jumlah} label={label} max={rowIsFull(r) ? r.jumlah : undefined} onChange={(next) => changeRow(r, next)} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl bg-sand-50 px-3 py-6 text-center text-sm text-sand-500">Belum ada produk yang dipilih.</p>
          )}
          {adaItem && (
            <dl className="mt-3 space-y-1.5 text-sm">
              {originalTotal > total && (
                <>
                  <div className="flex justify-between text-sand-600"><dt>Harga {jumlahItem} barang</dt><dd className="tabular-nums">{formatRupiah(originalTotal)}</dd></div>
                  <div className="flex justify-between text-brand-700"><dt>{discountLabel(rows.map((r) => ({ price: r.harga, unitPrice: discountedPrice(r), resellerPrice: r.resellerPrice })))}</dt><dd className="tabular-nums">−{formatRupiah(originalTotal - total)}</dd></div>
                </>
              )}
              <div className="flex justify-between text-base font-extrabold text-sand-900"><dt>Total</dt><dd className="tabular-nums">{formatRupiah(total)}</dd></div>
              <div className="leading-6 text-sand-500">{paymentRule}</div>
            </dl>
          )}
        </section>

        {buyerAuthenticated && buyerProfile ? (
          <div className="flex items-start justify-between gap-3 border-t border-sand-100 pt-4 text-sm">
            <div className="min-w-0">
              <p className="font-bold text-sand-900">{buyerProfile.name}</p>
              <p className="mt-0.5 break-words leading-5 text-sand-500">{[buyerProfile.phone, buyerProfile.email ?? "Email belum diisi"].filter(Boolean).join(" · ")}</p>
            </div>
            <Link href={`/account/profile?callbackUrl=${encodeURIComponent(`/po/${formToken}?checkout=1`)}`} className="shrink-0 font-bold text-brand-700 hover:underline">Ubah</Link>
          </div>
        ) : (
          <p className="rounded-xl bg-sun-50 px-4 py-3 text-sm leading-6 text-sand-800">Masuk sebagai Buyer untuk memilih cara bayar. Pilihan produk Anda tetap tersimpan.</p>
        )}

        {buyerAuthenticated && adaItem && (
          <>
            {gatewayEnabled && (
              <fieldset>
                <legend className="mb-2 text-sm font-bold text-sand-900">Cara bayar</legend>
                <div className="space-y-2">
                  <OptionCard name="metodeBayarRadio" value="GATEWAY" checked={metodeBayar === "GATEWAY"} disabled={orderingDisabled} onSelect={() => setMetodeBayar("GATEWAY")} title="QRIS atau Virtual Account" description="Langsung terkonfirmasi, tanpa unggah bukti.">
                    <GatewayMethodSelect amount={bankAmount} enabled={buyerAuthenticated} />
                  </OptionCard>
                  <OptionCard name="metodeBayarRadio" value="MANUAL" checked={metodeBayar === "MANUAL"} disabled={orderingDisabled || !manualTransferEnabled} onSelect={() => setMetodeBayar("MANUAL")} title="Transfer manual" description="Unggah bukti, lalu tunggu Seller memeriksanya." warning={manualTransferEnabled ? undefined : "Seller belum menyediakan rekening."} />
                </div>
              </fieldset>
            )}

            {!gateway && (
              <>
                {paymentScheme === "LUNAS" && shopeeAvailable && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-bold text-sand-900">Cara pengiriman</legend>
                    <div className="space-y-2">
                      {(Object.keys(METODE_PENGIRIMAN_LABEL) as MetodePengiriman[]).map((opt) => (
                        <OptionCard key={opt} name="metodePengirimanRadio" value={opt} checked={metode === opt} onSelect={() => setMetode(opt)} title={METODE_PENGIRIMAN_LABEL[opt]} />
                      ))}
                    </div>
                  </fieldset>
                )}

                {metode === "EKSPEDISI" && (
                  <Field label="Alamat pengiriman" required hint="Tulis nama penerima, nomor HP, dan alamat lengkap.">
                    <Textarea
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      rows={4}
                      placeholder="Contoh: Sari, 0812xxxx, Jl. Melati 5, Kec. Laweyan, Surakarta 57148"
                      required
                    />
                  </Field>
                )}

                {includeShopee && (
                  <div className="rounded-xl bg-accent-50 px-4 py-3 text-sm leading-6 text-sand-800">
                    {shopeeAmount > 0 && <p className="font-bold text-sand-900">{formatRupiah(shopeeAmount)} dibayar di Shopee, sisanya dibayar di sini.</p>}
                    <p>Ini bukan potongan harga: sebagian pembayaran dialihkan ke Shopee. Checkout di Shopee juga agar pesanan bisa dikirim. Tidak perlu unggah bukti.</p>
                    {linkCheckoutShopee && <a href={linkCheckoutShopee} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-bold text-accent-800 underline underline-offset-2">Buka checkout Shopee</a>}
                  </div>
                )}

                {displayedAccounts.length > 0 ? (
                  <div>
                    <p className="mb-2 text-sm font-bold text-sand-900">Transfer ke rekening Seller</p>
                    <div className="rounded-xl border border-sand-200 bg-cream-soft p-4"><TransferAccountList accounts={displayedAccounts} /></div>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-rose-700">Seller belum menyediakan rekening. {gatewayEnabled ? "Pilih QRIS atau Virtual Account." : "Hubungi Seller sebelum mengirim uang."}</p>
                )}
                {bankAmount > 0 && (
                  <FileUploadField name="buktiPembayaran" label={`Bukti transfer ${formatRupiah(bankAmount)}`} hint="JPG, PNG, WEBP, atau PDF, paling besar 4 MB." required disabled={orderingDisabled} />
                )}
              </>
            )}

            <PolicyConsent name="acceptPolicies" checked={acceptPolicies} onChange={setAcceptPolicies} disabled={orderingDisabled} />
          </>
        )}
      </CheckoutSheet>

      {preview && <ImagePreviewModal images={preview.images} startIndex={preview.start} title={preview.title} onClose={() => setPreview(null)} />}
      {showAccessModal && <BuyerAccessModal callbackUrl={`/po/${formToken}?checkout=1`} switchingAccount={switchingAccount} onClose={() => setShowAccessModal(false)} />}
      {colorModalVariant && (
        <div
          className="fixed inset-0 z-50 !m-0 flex items-end justify-center bg-sand-900/50 backdrop-blur-sm sm:items-center sm:px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="color-modal-heading"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setColorModalFor(null);
          }}
          onKeyDown={(event) => { if (event.key === "Escape" && !preview) setColorModalFor(null); }}
        >
          <div className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lg sm:max-w-md sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-sand-100 px-5 py-4">
              <div className="min-w-0">
                <h2 id="color-modal-heading" className="text-lg font-extrabold text-sand-900">{colorModalVariant.namaVarian}</h2>
                <p className="mt-0.5 text-sm text-sand-500">{formatRupiah(colorModalVariant.hargaReseller ?? colorModalVariant.harga)}{colorModalVariant.hargaReseller != null && " (harga reseller)"} · Sisa {colorModalVariant.sisa}</p>
              </div>
              <button type="button" autoFocus onClick={() => setColorModalFor(null)} aria-label="Tutup" className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sand-500 hover:bg-sand-100 hover:text-sand-900">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              {colorModalVariant.ukuranPilihan?.length ? renderSizeRows(colorModalVariant, orderingDisabled || colorModalVariant.sisa <= 0) : renderColorRows(colorModalVariant, orderingDisabled || colorModalVariant.sisa <= 0)}
            </div>
            <div className="border-t border-sand-100 px-5 pt-3" style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}>
              <Button type="button" className="min-h-12 w-full text-base" onClick={() => setColorModalFor(null)}>{variantTotalQty(colorModalVariant) > 0 ? `Selesai, ${variantTotalQty(colorModalVariant)} dipilih` : "Tutup"}</Button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function ImageArrow({ direction, label, onClick }: { direction: "prev" | "next"; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-sand-800 shadow-sm transition hover:bg-white ${direction === "prev" ? "left-1.5" : "right-1.5"}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d={direction === "prev" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} /></svg>
    </button>
  );
}
