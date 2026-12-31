import { api } from "@/lib/api";
import { Card, EmptyState } from "@/components/ui";
import { FilterBar, type FilterField } from "@/components/FilterBar";
import { PageHeader, Tabs } from "@/components/page";
import { Pagination } from "@/components/Pagination";
import { VerificationTable, type VerificationRow } from "./VerificationTable";
import { PaymentVerificationTable, type PaymentVerificationRow } from "./PaymentVerificationTable";
import { CancellationTable, type CancellationRow } from "./CancellationTable";
import { CheckoutGroupVerificationTable, type CheckoutGroupVerificationRow } from "./CheckoutGroupVerificationTable";

export const dynamic = "force-dynamic";

type Campaign = { id: string; namaProduk: string; variants: { id: string; namaVarian: string }[] };
type Envelope<T> = { data: T[]; meta: { page: number; totalPages: number; total: number; needsAction?: number } };
type Params = { tab?: string; campaignId?: string; variantId?: string; paymentType?: string; q?: string; page?: string };
type Tab = "orders" | "payments" | "checkout-gabungan" | "pembatalan";

const TABS: { tab: Tab; label: string; about: string; empty: string }[] = [
  { tab: "orders", label: "Pesanan baru", about: "Setujui pesanan supaya Buyer bisa membayar.", empty: "Tidak ada pesanan baru yang menunggu keputusan." },
  { tab: "payments", label: "Pembayaran", about: "Cocokkan nominal dan bukti transfer dengan mutasi rekening. Pembayaran QRIS terverifikasi otomatis dan tidak muncul di sini.", empty: "Tidak ada transfer manual yang menunggu verifikasi." },
  { tab: "checkout-gabungan", label: "Checkout gabungan", about: "Satu transfer untuk beberapa pesanan sekaligus.", empty: "Tidak ada checkout gabungan yang menunggu verifikasi." },
  { tab: "pembatalan", label: "Pembatalan", about: "Putuskan permintaan batal dari Buyer dan catat dana yang dikembalikan.", empty: "Tidak ada pengajuan pembatalan." },
];

export default async function VerificationPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const active = TABS.find((t) => t.tab === sp.tab) ?? TABS[0];
  const page = Math.max(1, Number(sp.page) || 1);
  const query = {
    orders: { campaignId: sp.campaignId, variantId: sp.variantId },
    payments: { campaignId: sp.campaignId, paymentType: sp.paymentType, search: sp.q },
    pembatalan: { campaignId: sp.campaignId },
  };
  // Tab lain cukup diambil satu baris: hanya jumlahnya yang ditampilkan.
  const paging = (tab: Tab) => (tab === active.tab ? { page, limit: 10 } : { page: 1, limit: 1 });
  const only = <T,>(tab: Tab, params: T) => (tab === active.tab ? params : undefined);
  const [campaigns, orders, payments, cancellations, checkoutGroups] = await Promise.all([
    api.listAll<Campaign>("/pre-orders"),
    api.get<Envelope<VerificationRow>>("/pesanan-verifikasi", { ...only("orders", query.orders), ...paging("orders") }),
    api.get<Envelope<PaymentVerificationRow>>("/payments/pending", { ...only("payments", query.payments), ...paging("payments") }),
    api.get<Envelope<CancellationRow>>("/pesanan-verifikasi/pembatalan", { ...only("pembatalan", query.pembatalan), ...paging("pembatalan") }),
    api.get<CheckoutGroupVerificationRow[]>("/orders/checkout-groups", { status: "PENDING_VERIFICATION" }),
  ]);
  const count: Record<Tab, number> = { orders: orders.meta.total, payments: payments.meta.total, pembatalan: cancellations.meta.needsAction ?? cancellations.meta.total, "checkout-gabungan": checkoutGroups.length };
  const meta = { orders: orders.meta, payments: payments.meta, pembatalan: cancellations.meta, "checkout-gabungan": null }[active.tab];
  const filtered = !!(sp.campaignId || sp.variantId || sp.paymentType || sp.q);
  const variants = campaigns.find((campaign) => campaign.id === sp.campaignId)?.variants ?? [];

  const fields: FilterField[] = [
    ...(active.tab === "payments" ? [{ type: "search", name: "q", placeholder: "Nama, kontak, atau ID pesanan" } satisfies FilterField] : []),
    { type: "select", name: "campaignId", label: "Batch PO", all: "Semua Batch PO", options: campaigns.map((c) => ({ value: c.id, label: c.namaProduk })) },
    ...(active.tab === "orders" && variants.length ? [{ type: "select", name: "variantId", label: "Varian", all: "Semua varian", options: variants.map((v) => ({ value: v.id, label: v.namaVarian })) } satisfies FilterField] : []),
    ...(active.tab === "payments" ? [{ type: "select", name: "paymentType", label: "Jenis pembayaran", all: "Semua jenis", options: [{ value: "DOWN_PAYMENT", label: "DP" }, { value: "SETTLEMENT", label: "Pelunasan" }, { value: "FULL_PAYMENT", label: "Bayar lunas" }] } satisfies FilterField] : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Verifikasi" description={active.about} />
      <Tabs label="Jenis verifikasi" items={TABS.map(({ tab, label }) => ({ label, active: tab === active.tab, count: count[tab], href: `/verifikasi?tab=${tab}${sp.campaignId ? `&campaignId=${encodeURIComponent(sp.campaignId)}` : ""}` }))} />
      {active.tab !== "checkout-gabungan" && <FilterBar key={active.tab} fields={fields} />}
      <Card>
        {active.tab === "checkout-gabungan" && checkoutGroups.length > 0 ? <CheckoutGroupVerificationTable rows={checkoutGroups} />
          : active.tab === "orders" && orders.data.length > 0 ? <VerificationTable rows={orders.data} />
          : active.tab === "payments" && payments.data.length > 0 ? <PaymentVerificationTable rows={payments.data} />
          : active.tab === "pembatalan" && cancellations.data.length > 0 ? <CancellationTable rows={cancellations.data} />
          : <EmptyState title={filtered ? "Tidak ada yang cocok" : "Semua sudah beres"} description={filtered ? "Ubah kata kunci atau hapus filter." : active.empty} />}
      </Card>
      {meta && <Pagination meta={{ ...meta, limit: 10 }} unit="antrean" />}
    </div>
  );
}
