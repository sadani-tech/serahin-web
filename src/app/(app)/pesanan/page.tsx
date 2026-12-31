import { api } from "@/lib/api";
import { Card, EmptyState } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { PageHeader } from "@/components/page";
import { Pagination } from "@/components/Pagination";
import { ORDER_STATUS_LABEL } from "@/lib/domain";
import type { OrderStatus } from "@/lib/types";
import { AllOrdersTable, type AllOrdersRow } from "./AllOrdersTable";

// Tabel pesanan lintas Batch PO (v2.3.9 FR-42.5) — sebelumnya route ini
// hanya redirect ke /pre-orders tanpa cara melihat pesanan tanpa masuk ke
// satu Batch PO dulu.
export const dynamic = "force-dynamic";

type Params = { q?: string; status?: string; payment?: string; campaignId?: string; page?: string; limit?: string };
type Envelope = {
  data: AllOrdersRow[];
  meta: { page: number; totalPages: number; total: number; limit: number };
  filters: { campaigns: { id: string; namaProduk: string }[] };
};

export default async function PesananPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const limit = [10, 25, 50, 100].includes(Number(sp.limit)) ? Number(sp.limit) : 10;
  const envelope = await api.get<Envelope>("/pesanan", {
    search: sp.q,
    orderStatus: sp.status,
    paymentStatus: sp.payment,
    campaignId: sp.campaignId,
    page,
    limit,
  });
  const hasFilter = !!sp.q || !!sp.status || !!sp.payment || !!sp.campaignId;

  return (
    <div className="space-y-5">
      <PageHeader title="Pesanan" description="Semua pesanan dari seluruh Batch PO Anda." />
      <FilterBar fields={[
        { type: "search", name: "q", placeholder: "Nama, kontak, atau ID pesanan" },
        { type: "select", name: "campaignId", label: "Batch PO", all: "Semua Batch PO", options: envelope.filters.campaigns.map((c) => ({ value: c.id, label: c.namaProduk })) },
        { type: "select", name: "status", label: "Status pesanan", all: "Semua status", options: (Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] })) },
        { type: "select", name: "payment", label: "Pembayaran", all: "Semua pembayaran", options: [
          { value: "PENDING_VERIFICATION", label: "Menunggu verifikasi" },
          { value: "VERIFIED", label: "Terverifikasi" },
          { value: "REJECTED", label: "Ditolak" },
          { value: "EXPIRED", label: "Kedaluwarsa" },
        ] },
      ]} />
      <Card>
        {envelope.data.length
          ? <AllOrdersTable rows={envelope.data} />
          : <EmptyState title={hasFilter ? "Tidak ada pesanan yang cocok" : "Belum ada pesanan"} description={hasFilter ? "Ubah kata kunci atau hapus filter." : "Bagikan link Batch PO Anda. Pesanan yang masuk akan muncul di sini."} />}
      </Card>
      <Pagination meta={envelope.meta} unit="pesanan" />
    </div>
  );
}
