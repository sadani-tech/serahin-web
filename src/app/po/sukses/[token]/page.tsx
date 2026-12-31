import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { api, ApiError } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { PublicFooter } from "@/components/PublicFooter";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { PageIcon } from "@/components/page";
import { LinkButton } from "@/components/ui";
import { ClearDraft } from "./ClearDraft";
import { ConversionEvent } from "@/components/ConversionEvent";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesanan Terkirim — Serahin",
  robots: { index: false, follow: false },
};

type SuccessOrder = {
  namaPembeli: string;
  tokenAkses: string;
  campaign: { namaProduk: string };
  items: {
    id: string;
    jumlah: number;
    hargaSaatPesan: string;
    variant: { namaVarian: string };
  }[];
};

export default async function PublicOrderSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ campaign?: string }>;
}) {
  const { token } = await params;
  const { campaign } = await searchParams;

  let order: SuccessOrder;
  try {
    order = await api.get<SuccessOrder>(`/public/order/${token}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const total = order.items.reduce(
    (s, it) => s + Number(it.hargaSaatPesan) * it.jumlah,
    0,
  );
  const totalQty = order.items.reduce((s, it) => s + it.jumlah, 0);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <ConversionEvent name="order_submitted" value={total} itemCount={totalQty} />
      <ClearDraft campaign={campaign} />
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-xl flex-1 space-y-5 px-4 py-6 sm:py-10">
        <section className="rounded-3xl border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sun-50 p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700"><PageIcon name="check" className="h-7 w-7" /></span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-sand-900">Pesanan terkirim</h1>
          <p className="mt-2 text-sm leading-6 text-sand-600">Terima kasih, {order.namaPembeli}. Seller akan memeriksa pembayaran Anda. Perkembangannya bisa dilihat di Pesanan saya.</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <LinkButton href={`/portal/${order.tokenAkses}`} className="min-h-12 text-base">Lihat pesanan</LinkButton>
            <LinkButton href="/catalog" variant="secondary" className="min-h-12 text-base">Belanja lagi</LinkButton>
          </div>
        </section>

        <section className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-extrabold text-sand-900">{order.campaign.namaProduk}</h2>
          <ul className="mt-3 divide-y divide-sand-100 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="text-sand-700">{item.variant.namaVarian} <span className="text-sand-500">× {item.jumlah}</span></span>
                <strong className="whitespace-nowrap text-sand-900">{formatRupiah(Number(item.hargaSaatPesan) * item.jumlah)}</strong>
              </li>
            ))}
          </ul>
          <p className="flex items-baseline justify-between gap-3 border-t border-sand-200 pt-3 text-sm font-extrabold text-sand-900"><span>Harga barang ({totalQty})</span><span>{formatRupiah(total)}</span></p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
