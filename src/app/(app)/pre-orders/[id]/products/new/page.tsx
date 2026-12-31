import { PageHeader } from "@/components/page";
import { api, ApiError } from "@/lib/api";
import { notFound } from "next/navigation";
import { createPreorderProduct } from "../../../actions";
import { ProductEditor } from "../ProductEditor";

export const dynamic = "force-dynamic";

export default async function NewProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let campaign: {
    vendors: { id: string; nama: string }[];
    paymentScheme?: "DP_PELUNASAN" | "LUNAS";
    dpTipe?: "PERSEN" | "NOMINAL" | null;
    dpPercent?: number | null;
    dpNominal?: string | number | null;
  };
  try {
    campaign = await api.get<typeof campaign>(`/pre-orders/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: `/pre-orders/${id}?tab=produk`, label: "Produk Batch PO" }} title="Tambah produk" />
      <ProductEditor
        action={createPreorderProduct.bind(null, id)}
        vendors={campaign.vendors}
        campaignId={id}
        submitLabel="Simpan produk"
        campaignDp={campaign}
      />
    </div>
  );
}
