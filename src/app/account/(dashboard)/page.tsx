import { api } from "@/lib/api";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { PageHeader, Tabs } from "@/components/page";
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
      salesEventItem?: { displayImages: string[]; productVariant: { images: string[] } };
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
  const data = await api.get<Dashboard>("/buyer/dashboard", { page: 1, limit: 10, statusGroup: status === "ALL" ? undefined : status });
  const active = FILTERS.find((item) => item.key === data.activeStatusGroup) ?? FILTERS[0];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Pesanan saya" />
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
      {data.orders.length > 0 ? (
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">{data.orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>
      ) : (
        <Card>
          <EmptyState title={active.empty} description={active.key === "ALL" ? "Pesanan Anda akan muncul di sini setelah checkout." : undefined} action={<LinkButton href="/catalog">Lihat katalog</LinkButton>} />
        </Card>
      )}
      <MoreBuyerOrders key={active.key} status={active.key} initialPage={1} totalPages={data.pagination.totalPages} initialCount={data.orders.length} total={data.pagination.total} />
    </main>
  );
}
