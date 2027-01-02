import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { api, ApiError } from "@/lib/api";
import { formatRupiah, formatWaktu } from "@/lib/format";
import type { PaymentScheme } from "@/lib/types";
import { RichText } from "@/components/RichText";
import { PublicFaq } from "@/components/PublicFaq";
import { isRichTextEmpty } from "@/lib/sanitize";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { ChatButtons } from "@/components/chat/ChatButtons";
import { PageIcon } from "@/components/page";
import type { TransferAccount } from "@/components/TransferAccountList";
import { PublicOrderForm } from "./PublicOrderForm";
import type { ChatStore } from "@/lib/chat";
import { getSession } from "@/lib/session";
import type { PromoRule } from "@/lib/quantity-promo";
import type { VariantImages } from "@/lib/variant-images";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Pre-Order — Serahin",
  robots: { index: false, follow: false },
};

type FormInfo = {
  id: string;
  namaProduk: string;
  seller?: ChatStore | null;
  deskripsi: string | null;
  harga: number;
  paymentScheme: PaymentScheme;
  dpTipe: "PERSEN" | "NOMINAL";
  dpPercent: number | null;
  dpNominal: number | null;
  tanggalTutup: string | null;
  bukaPesanan: boolean;
  gatewayEnabled?: boolean;
  manualTransferEnabled?: boolean;
  manualTransfer?: {
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
  } | null;
  manualTransfers?: TransferAccount[];
  linkCheckoutShopee?: string | null;
  nominalCheckoutShopee?: number | null;
  variants: {
    id: string;
    namaVarian: string;
    sisa: number;
    harga: number;
    hargaReseller?: number | null;
    promoMinQuantity?: number | null;
    promoRules?: PromoRule[] | null;
    promoDiscountPerUnit?: number | null;
    gambarUrl: string | null;
    images: string[];
    warna: string[];
    gambarWarna: VariantImages;
    kategori: string;
    label: string | null;
    ukuran: string | null;
    material: string | null;
    sku: string | null;
    deskripsi: string | null;
    // DP kustom Produk (v2.3.7 §3.18) — null berarti ikuti DP Batch PO
    // (dpTipe/dpPercent/dpNominal di level campaign di atas).
    dpTipe: "PERSEN" | "NOMINAL" | null;
    dpPercent: number | null;
    dpNominal: number | null;
    terjual?: number;
  }[];
};

export default async function PublicFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { token } = await params;
  const { checkout } = await searchParams;
  const session = await getSession();
  const buyerProfile = session?.role === "BUYER"
    ? await api.get<{ name: string; email: string | null; phone: string | null }>("/auth/buyer/profile").catch(() => ({ name: session.name, email: session.email, phone: null }))
    : null;

  let data: FormInfo;
  try {
    data = await api.get<FormInfo>(`/public/form/${token}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const adaSisa = data.variants.some((v) => v.sisa > 0);
  const hargaVarian = data.variants.map((v) => v.hargaReseller ?? v.harga);
  const hargaTerendah = Math.min(...hargaVarian);
  const hargaTertinggi = Math.max(...hargaVarian);
  const labelHarga =
    hargaVarian.length === 0
      ? formatRupiah(data.harga)
      : hargaTerendah === hargaTertinggi
        ? formatRupiah(hargaTerendah)
        : `${formatRupiah(hargaTerendah)} – ${formatRupiah(hargaTertinggi)}`;
  const alasanTidakBisaPesan = !data.bukaPesanan
    ? "Batch PO ini sedang tidak menerima pesanan."
    : !adaSisa
      ? "Kuota semua produk di Batch PO ini sudah habis."
      : undefined;

  const caraBayar = data.paymentScheme === "LUNAS"
    ? "Bayar penuh di awal"
    : `DP ${data.dpTipe === "NOMINAL" ? `${formatRupiah(data.dpNominal ?? 0)} per unit` : `${data.dpPercent ?? 50}%`}, sisanya setelah barang siap`;

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pb-32 pt-6 sm:px-6 lg:pt-8">
        <section aria-labelledby="po-title" className="rounded-2xl border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sun-50 p-4 shadow-sm sm:p-6">
          {data.seller && (
            <Link href={`/store/${data.seller.slug}`} className="-mt-1 mb-1 inline-flex min-h-9 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-900 hover:underline">
              {data.seller.businessName}<PageIcon name="arrow" className="h-4 w-4" />
            </Link>
          )}
          <h1 id="po-title" className="text-2xl font-extrabold tracking-tight text-sand-900 sm:text-[1.75rem] sm:leading-9">{data.namaProduk}</h1>
          <p className="mt-1.5 text-sm leading-6 text-sand-600"><strong className="text-base text-brand-700">{labelHarga}</strong> · {caraBayar}</p>
          {data.tanggalTutup && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sun-200 px-3 py-1.5 text-sm font-bold text-sand-900">
              <PageIcon name="clock" className="h-4 w-4" />{data.bukaPesanan ? "Pesan sebelum" : "Ditutup"} {formatWaktu(data.tanggalTutup)}
            </p>
          )}
          <ChatButtons store={data.seller} topic={{ type: "batch", name: data.namaProduk }} role={session?.role} className="mt-4" />
          {data.deskripsi && !isRichTextEmpty(data.deskripsi) && (
            <div className="mt-4 max-w-3xl border-t border-sand-200 pt-4 text-sm"><RichText html={data.deskripsi} /></div>
          )}
        </section>

        <PublicOrderForm
          formToken={token}
          variants={data.variants}
          gatewayEnabled={Boolean(data.gatewayEnabled)}
          manualTransferEnabled={Boolean(data.manualTransferEnabled)}
          manualTransfer={data.manualTransfer}
          manualTransfers={data.manualTransfers}
          linkCheckoutShopee={data.linkCheckoutShopee}
          nominalCheckoutShopee={data.nominalCheckoutShopee}
          paymentScheme={data.paymentScheme}
          dpTipe={data.dpTipe}
          dpPercent={data.dpPercent}
          dpNominal={data.dpNominal}
          orderingDisabled={Boolean(alasanTidakBisaPesan)}
          unavailableMessage={alasanTidakBisaPesan}
          buyerAuthenticated={session?.role === "BUYER"}
          switchingAccount={Boolean(session && session.role !== "BUYER")}
          buyerProfile={buyerProfile}
          resumeCheckout={checkout === "1"}
        />

        <PublicFaq campaignId={data.id} />
      </main>
    </div>
  );
}
