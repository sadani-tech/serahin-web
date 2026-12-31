import type { VariantImages } from "@/lib/variant-images";
import { api } from "@/lib/api";
import { Card, EmptyState } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { PageHeader } from "@/components/page";
import { Pagination } from "@/components/Pagination";
import ProdukTable from "@/components/ProdukTable";
import { ProdukModal } from "./ProdukModal";

export const dynamic = "force-dynamic";

export type ProdukRow = {
  id: string;
  nama: string;
  sku: string | null;
  kategori: string | null;
  ukuran: string | null;
  ukuranPilihan: string[];
  material: string | null;
  images: string[];
  gambarUrl: string | null;
  warna: string[];
  gambarWarna: VariantImages;
  deskripsi: string | null;
  isActive: boolean;
  jumlahBatchPO: number;
};

type ProdukEnvelope = { data: ProdukRow[]; meta: { total: number; page: number; limit: number; totalPages: number } };

export default async function ProdukListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page ?? 1) || 1;
  const produk = await api.get<ProdukEnvelope>("/produk", {
    q: sp.q || undefined,
    status: sp.status || undefined,
    page,
    limit: 20,
  });

  const filtered = !!(sp.q || sp.status);
  return (
    <div className="space-y-5">
      <PageHeader title="Produk" description="Simpan produk sekali, lalu pakai lagi di Batch PO mana pun." actions={<ProdukModal />} />
      <FilterBar fields={[
        { type: "search", name: "q", placeholder: "Nama, SKU, atau kategori" },
        { type: "select", name: "status", label: "Status", all: "Semua status", options: [{ value: "ACTIVE", label: "Aktif" }, { value: "INACTIVE", label: "Nonaktif" }] },
      ]} />
      <Card>
        {produk.data.length ? <ProdukTable produk={produk.data} />
          : filtered ? <EmptyState title="Tidak ada produk yang cocok" description="Ubah kata kunci atau hapus filter." />
          : <EmptyState title="Belum ada produk" description="Tambahkan produk pertama Anda, lalu pasang di Batch PO." action={<ProdukModal triggerLabel="+ Produk pertama" />} />}
      </Card>
      <Pagination meta={produk.meta} unit="produk" />
    </div>
  );
}
