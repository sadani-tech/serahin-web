import { api } from "@/lib/api";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { PageHeader } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";
import VendorTable, { type VendorRow } from "@/components/VendorTable";

export const dynamic = "force-dynamic";

export default async function VendorListPage({ searchParams }: { searchParams: Promise<{ search?: string; page?: string }> }) {
  const sp = await searchParams;
  const { data, meta } = await api.get<{ data: VendorRow[]; meta: PageMeta }>("/vendor", { search: sp.search, page: Math.max(1, Number(sp.page) || 1), limit: 20 });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendor"
        description="Bandingkan ketepatan waktu dan rating vendor sebelum membuka Batch PO berikutnya."
        actions={<LinkButton href="/vendor/baru">+ Tambah vendor</LinkButton>}
      />
      {(sp.search || meta.total > 5) && <FilterBar fields={[{ type: "search", name: "search", placeholder: "Nama vendor" }]} />}
      <Card>
        {data.length ? <VendorTable vendors={data} />
          : sp.search ? <EmptyState title="Tidak ada vendor yang cocok" description="Ubah kata kunci atau hapus filter." />
          : <EmptyState title="Belum ada vendor" description="Tambahkan vendor yang memproduksi barang Anda supaya kinerjanya tercatat." action={<LinkButton href="/vendor/baru">+ Tambah vendor</LinkButton>} />}
      </Card>
      <Pagination meta={meta} unit="vendor" />
    </div>
  );
}
