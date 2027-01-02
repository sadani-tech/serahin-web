import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { COMMERCE_ORDER_STATUS } from "@/lib/domain";
import { getSession } from "@/lib/session";
import { DataTable, Notice, PageHeader, Pill, Stat, StatGrid, type Tone } from "@/components/page";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { DestructiveActionForm } from "@/components/DestructiveActionForm";
import { archiveBuyer } from "../../management-actions";

type Detail = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  summary: { orderCount: number; totalPurchase: number };
  resellerMemberships: Array<{ id: string; decidedAt: string | null; seller: { id: string; businessName: string } }>;
  orders: Array<{
    id: string;
    status: string;
    createdAt: string;
    salesEvent: { title: string; seller: { businessName: string } | null };
    items: Array<{ quantity: number; unitPrice: string }>;
    payments: Array<{ verificationStatus: string; amount: string }>;
  }>;
};

function paymentOf(order: Detail["orders"][number], total: number): { label: string; tone: Tone } {
  const paid = order.payments.filter((p) => p.verificationStatus === "VERIFIED").reduce((sum, p) => sum + Number(p.amount), 0);
  if (order.payments.some((p) => p.verificationStatus === "PENDING_VERIFICATION")) return { label: "Menunggu verifikasi", tone: "warn" };
  if (total > 0 && paid >= total) return { label: "Lunas", tone: "good" };
  return paid > 0 ? { label: "Dibayar sebagian", tone: "warn" } : { label: "Belum bayar", tone: "danger" };
}

export default async function BuyerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  // Seller melihat riwayat pembeli lewat daftar Pembeli; halaman ini khusus Admin.
  if (session?.role !== "ADMIN") redirect("/pembeli");
  let buyer: Detail;
  try {
    buyer = await api.get<Detail>(`/admin/buyers/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const rows = buyer.orders.map((order) => ({ ...order, total: order.items.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0) }));

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/pembeli", label: "Pembeli" }}
        title={buyer.name}
        badge={<Pill tone={buyer.isActive ? "good" : "muted"}>{buyer.isActive ? "Aktif" : "Nonaktif"}</Pill>}
        description={<>{[buyer.email, buyer.phone].filter(Boolean).join(" · ") || "Belum ada kontak"} · bergabung {formatTanggal(buyer.createdAt)}</>}
      />
      <StatGrid count={3}>
        <Stat label="Pesanan" value={buyer.summary.orderCount} icon="bag" />
        <Stat label="Total belanja" value={formatRupiah(buyer.summary.totalPurchase)} icon="wallet" />
        <Stat label="Login terakhir" value={buyer.lastLoginAt ? formatTanggal(buyer.lastLoginAt) : "Belum pernah"} icon="clock" className="col-span-2 sm:col-span-1" />
      </StatGrid>
      {buyer.resellerMemberships.length > 0 && (
        <Notice>Reseller aktif di {buyer.resellerMemberships.map(({ id: rowId, seller }, index) => <span key={rowId}>{index > 0 && ", "}<Link href={`/penjual/${seller.id}`} className="font-bold text-brand-700 hover:underline">{seller.businessName}</Link></span>)}.</Notice>
      )}
      <Card>
        <CardHeader title="Riwayat pesanan" />
        {rows.length === 0 ? <EmptyState title="Belum ada pesanan" /> : (
          <DataTable
            rows={rows}
            rowKey={(order) => order.id}
            columns={[
              { key: "po", header: "Batch PO", mobile: "title", cell: (order) => <><Link href={`/pesanan/${order.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{order.salesEvent.title}</Link><p className="text-xs text-sand-500">{order.salesEvent.seller?.businessName ?? "Serahin"} · {formatTanggal(order.createdAt)}</p></> },
              { key: "status", header: "Status pesanan", mobile: "aside", cell: (order) => <Pill>{COMMERCE_ORDER_STATUS[order.status] ?? order.status}</Pill> },
              { key: "bayar", header: "Pembayaran", cell: (order) => { const payment = paymentOf(order, order.total); return <Pill tone={payment.tone}>{payment.label}</Pill>; } },
              { key: "total", header: "Nilai", align: "right", cell: (order) => <b className="text-sand-900">{formatRupiah(order.total)}</b> },
            ]}
          />
        )}
      </Card>
      <Card className="p-4 sm:p-5">
        <h2 className="text-base font-extrabold text-sand-900">Hapus data pembeli</h2>
        <p className="mb-3 mt-0.5 text-sm text-sand-500">Pembeli tanpa pesanan dihapus. Pembeli yang pernah memesan dinonaktifkan dan data pribadinya disamarkan.</p>
        <DestructiveActionForm action={archiveBuyer.bind(null, id)} target={buyer.email ?? buyer.name} label="Hapus data pembeli" list="/pembeli" />
      </Card>
    </div>
  );
}
