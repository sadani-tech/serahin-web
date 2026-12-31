import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import { PageHeader, Pill } from "@/components/page";
import { QuotaBar } from "@/components/QuotaBar";
import { SALES_EVENT_STATUS } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ProdukForm } from "../ProdukForm";
import type { VariantImages } from "@/lib/variant-images";
import { updateProduk } from "../actions";
import { ProdukActiveToggle } from "./ProdukActiveToggle";

export const dynamic = "force-dynamic";

type ProdukDetail = {
  id: string;
  nama: string;
  sku: string | null;
  kategori: string | null;
  ukuran: string | null;
  ukuranPilihan: string[];
  material: string | null;
  images: string[];
  warna: string[];
  gambarWarna: VariantImages;
  deskripsi: string | null;
  isActive: boolean;
  jumlahBatchPO: number;
  riwayatPemakaian: {
    salesEventId: string;
    namaBatchPO: string;
    status: string;
    tanggalBuka: string;
    tanggalTutup: string;
    harga: string;
    kuotaMaks: number;
    terisi: number;
  }[];
};

export default async function ProdukDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let produk: ProdukDetail;
  try {
    produk = await api.get<ProdukDetail>(`/produk/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/produk", label: "Produk" }}
        title={produk.nama}
        badge={<Pill tone={produk.isActive ? "good" : "muted"}>{produk.isActive ? "Aktif" : "Nonaktif"}</Pill>}
        description={[produk.kategori, produk.sku ? `SKU ${produk.sku}` : null, produk.jumlahBatchPO ? `dipakai di ${produk.jumlahBatchPO} Batch PO` : "belum dipakai"].filter(Boolean).join(" · ")}
        actions={<ProdukActiveToggle produkId={produk.id} isActive={produk.isActive} />}
      />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProdukForm
            action={updateProduk.bind(null, produk.id)}
            initial={{
              nama: produk.nama,
              sku: produk.sku ?? undefined,
              kategori: produk.kategori ?? undefined,
              ukuran: produk.ukuran ?? undefined,
              ukuranPilihan: produk.ukuranPilihan,
              material: produk.material ?? undefined,
              deskripsi: produk.deskripsi ?? undefined,
              images: produk.images,
              warna: produk.warna,
              gambarWarna: produk.gambarWarna,
            }}
            submitLabel="Simpan perubahan"
          />
        </div>

        <div>
          <Card>
            <CardHeader title="Dipakai di Batch PO" />
            {produk.riwayatPemakaian.length === 0 ? (
              <EmptyState title="Belum dipakai" description="Buka Batch PO, lalu tambahkan produk ini dari tab Produk." action={<LinkButton href="/pre-orders" variant="secondary">Buka Pre-Order</LinkButton>} />
            ) : (
              <ul className="divide-y divide-sand-100">
                {produk.riwayatPemakaian.map((r) => (
                  <li key={r.salesEventId} className="px-4 py-3 sm:px-5">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/pre-orders/${r.salesEventId}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{r.namaBatchPO}</Link>
                      <Pill tone={r.status === "OPEN" ? "good" : "default"}>{SALES_EVENT_STATUS[r.status] ?? r.status}</Pill>
                    </div>
                    <p className="mb-2 mt-0.5 text-xs text-sand-500">{formatRupiah(r.harga)} · {formatTanggal(r.tanggalBuka)} sampai {formatTanggal(r.tanggalTutup)}</p>
                    <QuotaBar filled={r.terisi} quota={r.kuotaMaks} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
