import type { Metadata } from "next";
import { api, ApiError } from "@/lib/api";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { PageIcon } from "@/components/page";
import { LinkButton } from "@/components/ui";
import { PublicFooter } from "@/components/PublicFooter";
import { ConversionEvent } from "@/components/ConversionEvent";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status Pembayaran — Serahin",
  robots: { index: false, follow: false },
};

type ReconcileResult = { status: string; orderToken: string | null };

// Return URL untuk provider yang memakai hosted checkout. GDC QRIS/VA biasanya
// tetap di portal, tetapi halaman ini dipertahankan sebagai fallback kontrak
// payment-service. Query hanya petunjuk; backend tetap sinkron ke provider.
export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const gatewayOrderId = first(sp.merchantOrderId) ?? first(sp.ref);
  const tokenHint = first(sp.token);

  let result: ReconcileResult | null = null;
  let errorMsg: string | null = null;

  if (gatewayOrderId) {
    try {
      result = await api.post<ReconcileResult>(
        "/public/payment-gateway/reconcile",
        { gatewayOrderId },
      );
    } catch (e) {
      errorMsg =
        e instanceof ApiError
          ? e.message
          : "Tidak bisa memeriksa status pembayaran saat ini.";
    }
  }

  const orderToken = result?.orderToken ?? tokenHint ?? null;
  const paid = result?.status === "PAID";
  const failed = result?.status === "EXPIRED" || result?.status === "FAILED";

  const view = paid
    ? { title: "Pembayaran berhasil", copy: "Terima kasih. Pesanan Anda sudah diperbarui.", icon: "check" as const, tone: "bg-brand-100 text-brand-700" }
    : failed
      ? { title: "Pembayaran belum berhasil", copy: "Waktu bayar habis atau pembayaran ditolak. Anda bisa mencoba lagi dari halaman pesanan.", icon: "alert" as const, tone: "bg-rose-100 text-rose-700" }
      : { title: "Pembayaran sedang diperiksa", copy: "Biasanya hanya beberapa menit. Buka halaman pesanan untuk melihat hasilnya.", icon: "clock" as const, tone: "bg-sun-100 text-sun-900" };

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <ConversionEvent name={paid ? "payment_paid" : failed ? "payment_failed" : "payment_pending"} />
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-lg flex-1 px-4 py-8 sm:py-12">
        <section className="rounded-3xl border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sun-50 p-6 text-center shadow-sm sm:p-8">
          <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${view.tone}`}><PageIcon name={view.icon} className="h-7 w-7" /></span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-sand-900">{view.title}</h1>
          <p className="mt-2 text-sm leading-6 text-sand-600">{view.copy}</p>
          {errorMsg && <p className="mt-2 text-sm text-sand-500">{errorMsg}</p>}
          <LinkButton href={orderToken ? `/portal/${orderToken}` : "/account"} className="mt-6 min-h-12 w-full text-base">Lihat pesanan</LinkButton>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
