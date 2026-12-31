import Link from "next/link";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { PageHeader, PageIcon, Tabs } from "@/components/page";
import type { BuyerBilling } from "@/lib/buyer-order";
import { MoreBuyerOrders, OrderCard } from "./MoreBuyerOrders";

type StatusGroup = "ALL" | "TO_PAY" | "PROCESSING" | "TO_SHIP" | "SHIPPED" | "COMPLETED" | "CANCELLED";
export type Dashboard = {
  summary: {
    total: number; active: number; awaitingPayment: number; completed: number;
    toPay: number; processing: number; toShip: number; shipped: number; cancelled: number;
  };
  activeStatusGroup: StatusGroup;
  orders: Array<{
    id: string; status: string; publicToken: string; paymentStatus: "UNPAID" | "DOWN_PAYMENT" | "PAID"; orderProgressStatus: string; createdAt: string;
    nextAction: string;
    rejectionReason: string | null;
    salesEvent: { title: string };
    items: Array<{
      quantity: number; unitPrice: string; variantNameSnapshot?: string;
      imageUrl?: string | null;
    }>;
    billing: BuyerBilling;
  }>;
  pagination: { page: number; total: number; totalPages: number };
};

const FILTERS = [
  { key: "ALL", label: "Semua", summary: "total", empty: "Belum ada pesanan" },
  { key: "TO_PAY", label: "Belum bayar", summary: "toPay", empty: "Tidak ada tagihan" },
  { key: "PROCESSING", label: "Diproses", summary: "processing", empty: "Tidak ada pesanan yang diproses" },
  { key: "TO_SHIP", label: "Siap dikirim", summary: "toShip", empty: "Tidak ada pesanan yang siap dikirim" },
  { key: "SHIPPED", label: "Dikirim", summary: "shipped", empty: "Tidak ada pesanan dalam pengiriman" },
  { key: "COMPLETED", label: "Selesai", summary: "completed", empty: "Belum ada pesanan selesai" },
  { key: "CANCELLED", label: "Batal", summary: "cancelled", empty: "Tidak ada pesanan batal" },
] as const satisfies ReadonlyArray<{ key: StatusGroup; label: string; summary: keyof Dashboard["summary"]; empty: string }>;

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const query = await searchParams;
  const status = FILTERS.find((item) => item.key === query.status)?.key ?? "ALL";
  const [data, groups] = await Promise.all([
    api.get<Dashboard>("/buyer/dashboard", { page: 1, limit: 10, statusGroup: status === "ALL" ? undefined : status }),
    api.get<Array<{ id: string; status: string; orders: unknown[]; totalAmountTarget: number }>>("/buyer/checkout-groups"),
  ]);
  const unpaidGroups = groups.filter((group) => group.status === "AWAITING_PAYMENT" || group.status === "REJECTED");
  const active = FILTERS.find((item) => item.key === data.activeStatusGroup) ?? FILTERS[0];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Pesanan" />
      <Tabs
        label="Status pesanan"
        items={FILTERS.map((item) => ({
          href: item.key === "ALL" ? "/account" : `/account?status=${item.key}`,
          label: item.label,
          active: item.key === active.key,
          count: data.summary[item.summary],
          quiet: item.key !== "TO_PAY",
        }))}
      />
      {groups.length > 0 && (
        <Link href={unpaidGroups.length === 1 ? `/account/checkout-groups/${unpaidGroups[0].id}` : "/account/checkout-groups"} className={`flex min-h-13 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm sm:px-5 ${unpaidGroups.length ? "border-sun-300 bg-sun-50 hover:bg-sun-100" : "border-sand-200 bg-white hover:bg-sand-50"}`}>
          <span className="min-w-0">
            <b className="block text-sand-900">{unpaidGroups.length === 1 ? `Bayar ${unpaidGroups[0].orders.length} pesanan sekaligus` : unpaidGroups.length ? `${unpaidGroups.length} pembayaran sekaligus menunggu transfer` : "Pesanan yang dibayar sekaligus"}</b>
            {unpaidGroups.length === 1 && <span className="text-sand-600">Satu transfer {formatRupiah(unpaidGroups[0].totalAmountTarget)}</span>}
          </span>
          <PageIcon name="arrow" className="h-4 w-4 shrink-0 text-sand-500" />
        </Link>
      )}
      {data.orders.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">{data.orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>
      ) : (
        <Card>
          <EmptyState title={active.empty} description={active.key === "ALL" ? "Pesanan Anda akan muncul di sini setelah checkout." : undefined} action={<LinkButton href="/catalog">Lihat katalog</LinkButton>} />
        </Card>
      )}
      <MoreBuyerOrders key={active.key} status={active.key} initialPage={1} totalPages={data.pagination.totalPages} initialCount={data.orders.length} total={data.pagination.total} />
    </main>
  );
}
