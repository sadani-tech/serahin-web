import Link from "next/link";
import { api } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ProofViewerButton } from "@/components/ProofViewerButton";
import { Card, EmptyState, Select } from "@/components/ui";
import { VerificationTable, type VerificationRow } from "./VerificationTable";
import { PaymentVerificationTable, type PaymentVerificationRow } from "./PaymentVerificationTable";
import { CancellationTable, type CancellationRow } from "./CancellationTable";
import { CheckoutGroupVerificationTable, type CheckoutGroupVerificationRow } from "./CheckoutGroupVerificationTable";

type ShopeeCheckoutRow = { id: string; orderId: string; namaPembeli: string; namaProduk: string; jumlah: string; status: string; submittedAt: string; proofFile: string | null };

export const dynamic = "force-dynamic";

type Campaign = { id: string; namaProduk: string; variants: { id: string; namaVarian: string }[] };
type Envelope<T> = { data: T[]; meta: { page: number; totalPages: number; total: number } };
type Params = { tab?: string; campaignId?: string; variantId?: string; paymentType?: string; q?: string; page?: string };

export default async function VerificationPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const tab = sp.tab === "payments" ? "payments" : sp.tab === "shopee" ? "shopee" : sp.tab === "pembatalan" ? "pembatalan" : sp.tab === "checkout-gabungan" ? "checkout-gabungan" : "orders";
  const page = Math.max(1, Number(sp.page) || 1);
  const [campaigns, queue, checkoutGroups] = await Promise.all([
    api.list<Campaign>("/pre-orders"),
    tab === "payments"
      ? api.get<Envelope<PaymentVerificationRow>>("/payments/pending", { campaignId: sp.campaignId, paymentType: sp.paymentType, search: sp.q, page, limit: 10 })
      : tab === "shopee"
        ? api.get<Envelope<ShopeeCheckoutRow>>("/shopee-checkouts/unchecked", { campaignId: sp.campaignId, page, limit: 10 })
      : tab === "pembatalan"
        ? api.get<Envelope<CancellationRow>>("/pesanan-verifikasi/pembatalan", { campaignId: sp.campaignId, page, limit: 10 })
        : tab === "checkout-gabungan"
          ? Promise.resolve({ data: [], meta: { page: 1, totalPages: 1, total: 0 } } as Envelope<VerificationRow>)
          : api.get<Envelope<VerificationRow>>("/pesanan-verifikasi", { campaignId: sp.campaignId, variantId: sp.variantId, page, limit: 10 }),
    tab === "checkout-gabungan" ? api.get<CheckoutGroupVerificationRow[]>("/orders/checkout-groups", { status: "PENDING_VERIFICATION" }) : Promise.resolve([] as CheckoutGroupVerificationRow[]),
  ]);
  const selectedCampaign = campaigns.find((campaign) => campaign.id === sp.campaignId);
  const ordersQueue = queue as Envelope<VerificationRow>;
  const paymentsQueue = queue as Envelope<PaymentVerificationRow>;
  const shopeeQueue = queue as Envelope<ShopeeCheckoutRow>;
  const cancellationQueue = queue as Envelope<CancellationRow>;
  const tabQuery = (next: string) => ({ tab: next, ...(sp.campaignId ? { campaignId: sp.campaignId } : {}) });

  return <div className="space-y-6">
    <header className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-brand-100">Antrean tindakan</p><h1 className="mt-2 text-3xl font-extrabold">Verifikasi</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-brand-50">Tinjau detail dan bukti sebelum memutuskan pesanan, pembayaran, checkout gabungan, atau pembatalan.</p><p className="mt-4 text-sm font-bold">{tab === "checkout-gabungan" ? checkoutGroups.length : queue.meta.total} item pada tab ini</p></header>
    <nav aria-label="Jenis verifikasi" className="flex gap-2 overflow-x-auto border-b border-sand-200">
      <Link href={{ pathname: "/verifikasi", query: tabQuery("orders") }} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold ${tab === "orders" ? "border-brand-600 text-brand-700" : "border-transparent text-sand-500"}`}>Pesanan baru</Link>
      <Link href={{ pathname: "/verifikasi", query: tabQuery("payments") }} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold ${tab === "payments" ? "border-brand-600 text-brand-700" : "border-transparent text-sand-500"}`}>Pembayaran</Link>
      <Link href={{ pathname: "/verifikasi", query: tabQuery("shopee") }} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold ${tab === "shopee" ? "border-brand-600 text-brand-700" : "border-transparent text-sand-500"}`}>Checkout Shopee</Link>
      <Link href={{ pathname: "/verifikasi", query: tabQuery("checkout-gabungan") }} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold ${tab === "checkout-gabungan" ? "border-brand-600 text-brand-700" : "border-transparent text-sand-500"}`}>Checkout Gabungan</Link>
      <Link href={{ pathname: "/verifikasi", query: tabQuery("pembatalan") }} className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-bold ${tab === "pembatalan" ? "border-brand-600 text-brand-700" : "border-transparent text-sand-500"}`}>Pembatalan</Link>
    </nav>

    {tab !== "checkout-gabungan" && <Card className="p-4"><form className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="tab" value={tab} />
      {tab === "payments" && <label className="min-w-56 flex-1 text-sm">Cari Buyer atau pesanan<input name="q" defaultValue={sp.q ?? ""} placeholder="Nama, email, telepon, ID pesanan" className="mt-1 block min-h-11 w-full rounded-xl border border-sand-300 px-3 text-sm" /></label>}
      <label className="text-sm">Batch PO<Select name="campaignId" defaultValue={sp.campaignId ?? ""} className="mt-1 block"><option value="">Semua Batch PO</option>{campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.namaProduk}</option>)}</Select></label>
      {tab === "orders" && <label className="text-sm">Varian<Select name="variantId" defaultValue={sp.variantId ?? ""} className="mt-1 block"><option value="">Semua varian</option>{selectedCampaign?.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.namaVarian}</option>)}</Select></label>}
      {tab === "payments" && <label className="text-sm">Jenis pembayaran<Select name="paymentType" defaultValue={sp.paymentType ?? ""} className="mt-1 block"><option value="">Semua jenis</option><option value="DOWN_PAYMENT">DP</option><option value="SETTLEMENT">Pelunasan</option><option value="FULL_PAYMENT">Lunas</option></Select></label>}
      <button className="min-h-11 rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-brand">Terapkan</button>
      {(sp.campaignId || sp.variantId || sp.paymentType || sp.q) && <Link className="py-2 text-sm text-sand-500" href={`/verifikasi?tab=${tab}`}>Reset</Link>}
    </form></Card>}

    {tab === "checkout-gabungan"
      ? <Card>{checkoutGroups.length
          ? <CheckoutGroupVerificationTable rows={checkoutGroups} />
          : <EmptyState title="Antrean kosong" description="Tidak ada checkout gabungan yang menunggu verifikasi." />}
        </Card>
      : <>
          <Card>{queue.data.length
            ? tab === "payments" ? <PaymentVerificationTable rows={paymentsQueue.data} /> : tab === "shopee" ? <ShopeeCheckoutList rows={shopeeQueue.data} /> : tab === "pembatalan" ? <CancellationTable rows={cancellationQueue.data} /> : <VerificationTable rows={ordersQueue.data} />
            : <EmptyState title="Antrean kosong" description={tab === "payments" ? "Tidak ada pembayaran manual yang menunggu verifikasi." : tab === "shopee" ? "Semua checkout Shopee sudah dicek." : tab === "pembatalan" ? "Tidak ada pengajuan pembatalan." : "Tidak ada pesanan baru untuk filter ini."} />}
          </Card>
          {queue.meta.totalPages > 1 && <div className="flex justify-between text-sm">
            <PageLink disabled={page <= 1} sp={sp} page={page - 1}>Sebelumnya</PageLink>
            <span>Halaman {page} dari {queue.meta.totalPages} · {queue.meta.total} data</span>
            <PageLink disabled={page >= queue.meta.totalPages} sp={sp} page={page + 1}>Berikutnya</PageLink>
          </div>}
        </>}
  </div>;
}

function ShopeeCheckoutList({ rows }: { rows: ShopeeCheckoutRow[] }) {
  return <ul className="divide-y divide-sand-100">{rows.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
    <div className="min-w-0"><p className="font-bold text-sand-900">{row.namaPembeli}</p><p className="text-xs text-sand-500">{row.namaProduk} · {formatTanggal(row.submittedAt)} · {row.status === "VERIFIED" ? "Diterima otomatis" : "Menunggu verifikasi"}</p>{row.proofFile && <ProofViewerButton url={row.proofFile} className="mt-1 inline-block text-xs font-semibold underline" />}</div>
    <div className="flex items-center gap-3"><strong className="text-sand-900">{formatRupiah(row.jumlah)}</strong><Link href={`/pesanan/${row.orderId}`} className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-4 font-bold text-white">Cek pesanan</Link></div>
  </li>)}</ul>;
}

function PageLink({ disabled, sp, page, children }: { disabled: boolean; sp: Params; page: number; children: React.ReactNode }) {
  return <Link aria-disabled={disabled} className={disabled ? "pointer-events-none text-sand-300" : "font-bold text-brand-700"} href={{ pathname: "/verifikasi", query: { ...sp, page } }}>{children}</Link>;
}
