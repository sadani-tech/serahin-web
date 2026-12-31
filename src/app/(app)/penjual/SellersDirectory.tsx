import Link from "next/link";
import { api } from "@/lib/api";
import { SELLER_STATUS } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { Card, EmptyState } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { DataTable, Pill } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";

type Params = { search?: string; status?: string; page?: string; limit?: string; sort?: string; order?: string };
type Seller = { id: string; slug: string; businessName: string; contactEmail: string | null; status: string; registeredAt: string; eventCount: number; orderCount: number; transactionValue: number; lastActivityAt: string; account: { email: string; isActive: boolean } | null };

export default async function SellersDirectory({ sp }: { sp: Params }) {
  const res = await api.get<{ data: Seller[]; meta: PageMeta }>("/admin/sellers", sp);
  return (
    <>
      <FilterBar fields={[
        { type: "search", name: "search", placeholder: "Nama bisnis atau email" },
        { type: "select", name: "status", label: "Status", all: "Semua status", options: Object.entries(SELLER_STATUS).map(([value, { label }]) => ({ value, label })) },
        { type: "sort", name: "sort", orderName: "order", defaultValue: "registeredAt:desc", options: [{ value: "registeredAt:desc", label: "Terbaru bergabung" }, { value: "registeredAt:asc", label: "Terlama bergabung" }, { value: "businessName:asc", label: "Nama A–Z" }, { value: "updatedAt:desc", label: "Baru diperbarui" }] },
      ]} />
      <Card>
        {res.data.length === 0 ? <EmptyState title="Tidak ada penjual yang cocok" description="Ubah kata kunci atau hapus filter." /> : (
          <DataTable
            rows={res.data}
            rowKey={(s) => s.id}
            columns={[
              { key: "nama", header: "Penjual", mobile: "title", cell: (s) => <><Link href={`/penjual/${s.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{s.businessName}</Link><p className="text-xs text-sand-500">{s.account?.email ?? s.contactEmail ?? `Toko ${s.slug}`}</p></> },
              { key: "status", header: "Status", mobile: "aside", cell: (s) => <Pill tone={SELLER_STATUS[s.status]?.tone}>{SELLER_STATUS[s.status]?.label ?? s.status}</Pill> },
              { key: "po", header: "Batch PO", align: "right", cell: (s) => s.eventCount },
              { key: "pesanan", header: "Pesanan", align: "right", cell: (s) => s.orderCount },
              { key: "nilai", header: "Nilai transaksi", align: "right", cell: (s) => <b className="text-sand-900">{formatRupiah(s.transactionValue)}</b> },
              { key: "aktif", header: "Aktivitas terakhir", className: "whitespace-nowrap", cell: (s) => formatTanggal(s.lastActivityAt) },
            ]}
          />
        )}
      </Card>
      <Pagination meta={res.meta} unit="penjual" />
    </>
  );
}
