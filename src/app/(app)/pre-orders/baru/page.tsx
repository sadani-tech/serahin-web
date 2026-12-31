import { PageHeader } from "@/components/page";
import { api } from "@/lib/api";
import { PreorderForm, type VendorOption } from "../PreorderForm";
import { createPreorder } from "../actions";
import { computeVendorStats, type EvalInput } from "@/lib/vendor";

export const dynamic = "force-dynamic";

type VendorRow = {
  id: string;
  nama: string;
  _count: { campaigns: number };
  evaluations: EvalInput[];
};

export default async function NewPreorderPage() {
  const vendors = await api.listAll<VendorRow>("/vendor");

  const vendorOptions: VendorOption[] = vendors.map((v) => {
    const stats = computeVendorStats(v.evaluations);
    return {
      id: v.id,
      nama: v.nama,
      avgRating: stats.avgRating,
      jumlahTelat: stats.jumlahTelat,
      jumlahKampanye: v._count.campaigns,
    };
  });

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: "/pre-orders", label: "Pre-Order" }} title="Buat Batch PO" description="Disimpan sebagai draf. Produk ditambahkan di langkah berikutnya." />

      <PreorderForm
        action={createPreorder}
        submitLabel="Simpan dan tambah produk"
        vendors={vendorOptions}
      />
    </div>
  );
}
