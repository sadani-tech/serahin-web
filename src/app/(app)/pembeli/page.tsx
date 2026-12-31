import Link from "next/link";
import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import { formatRupiah, formatTanggal } from "@/lib/format";
import PembeliTable, { type PembeliRow } from "@/components/PembeliTable";
import { Card, EmptyState } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { DataTable, PageHeader, Pill } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";

export const dynamic = "force-dynamic";
type Params = { search?: string; campaignId?: string; status?: string; page?: string; limit?: string; sort?: string; order?: string };
type Buyer = { id: string; name: string; email: string | null; phone: string | null; isActive: boolean; isRegistered: boolean; createdAt: string; orderCount: number; totalPurchase: number; lastTransactionAt: string | null };

export default async function PembeliPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [sp, session] = await Promise.all([searchParams, getSession()]);
  if (session?.role === "ADMIN") return <AdminBuyerList sp={sp} />;
  const [campaigns, res] = await Promise.all([
    api.listAll<{ id: string; namaProduk: string }>("/pre-orders", { sort: "namaProduk", order: "asc" }),
    api.get<{ data: PembeliRow[]; meta: PageMeta }>("/pembeli", sp),
  ]);
  const filtered = !!(sp.search || sp.campaignId);
  return (
    <div className="space-y-5">
      <PageHeader title="Pembeli" description="Kontak dan riwayat belanja pembeli di toko Anda." />
      <FilterBar fields={[
        { type: "search", name: "search", placeholder: "Nama, WhatsApp, atau email" },
        { type: "select", name: "campaignId", label: "Pernah ikut", all: "Semua Batch PO", options: campaigns.map((c) => ({ value: c.id, label: c.namaProduk })) },
        { type: "sort", name: "sort", orderName: "order", defaultValue: "createdAt:desc", options: [{ value: "createdAt:desc", label: "Terbaru" }, { value: "namaPembeli:asc", label: "Nama A–Z" }, { value: "namaPembeli:desc", label: "Nama Z–A" }] },
      ]} />
      <Card>
        {res.data.length
          ? <PembeliTable rows={res.data} />
          : <EmptyState title={filtered ? "Tidak ada pembeli yang cocok" : "Belum ada pembeli"} description={filtered ? "Ubah kata kunci atau hapus filter." : "Pembeli muncul di sini setelah ada pesanan masuk."} />}
      </Card>
      <Pagination meta={res.meta} unit="pembeli" />
    </div>
  );
}

async function AdminBuyerList({ sp }: { sp: Params }) {
  const res = await api.get<{ data: Buyer[]; meta: PageMeta }>("/admin/buyers", { search: sp.search, status: sp.status, page: sp.page, limit: sp.limit, sort: sp.sort, order: sp.order });
  const filtered = !!(sp.search || sp.status);
  return (
    <div className="space-y-5">
      <PageHeader title="Pembeli" description="Semua pembeli di Serahin, termasuk yang datanya dibuat dari pesanan Seller dan belum punya akun login." />
      <FilterBar fields={[
        { type: "search", name: "search", placeholder: "Nama, email, atau telepon" },
        { type: "select", name: "status", label: "Status akun", all: "Semua status", options: [{ value: "ACTIVE", label: "Aktif" }, { value: "INACTIVE", label: "Nonaktif" }] },
        { type: "sort", name: "sort", orderName: "order", defaultValue: "createdAt:desc", options: [{ value: "createdAt:desc", label: "Terbaru bergabung" }, { value: "createdAt:asc", label: "Terlama bergabung" }, { value: "name:asc", label: "Nama A–Z" }, { value: "lastLoginAt:desc", label: "Login terakhir" }] },
      ]} />
      <Card>
        {res.data.length === 0 ? <EmptyState title={filtered ? "Tidak ada pembeli yang cocok" : "Belum ada pembeli"} description={filtered ? "Ubah kata kunci atau hapus filter." : undefined} /> : (
          <DataTable
            rows={res.data}
            rowKey={(buyer) => buyer.id}
            columns={[
              { key: "nama", header: "Pembeli", mobile: "title", cell: (buyer) => <><Link href={`/pembeli/${buyer.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{buyer.name}</Link><p className="text-xs text-sand-500">{[buyer.email, buyer.phone].filter(Boolean).join(" · ") || "Belum ada kontak"}</p></> },
              { key: "status", header: "Status", mobile: "aside", cell: (buyer) => !buyer.isActive ? <Pill tone="muted">Nonaktif</Pill> : buyer.isRegistered ? <Pill tone="good">Punya akun</Pill> : <Pill>Belum punya akun</Pill> },
              { key: "pesanan", header: "Pesanan", align: "right", cell: (buyer) => buyer.orderCount },
              { key: "nilai", header: "Total belanja", align: "right", cell: (buyer) => <b className="text-sand-900">{formatRupiah(buyer.totalPurchase)}</b> },
              { key: "terakhir", header: "Transaksi terakhir", mobile: "none", className: "whitespace-nowrap", cell: (buyer) => buyer.lastTransactionAt ? formatTanggal(buyer.lastTransactionAt) : "—" },
            ]}
          />
        )}
      </Card>
      <Pagination meta={res.meta} unit="pembeli" />
    </div>
  );
}
