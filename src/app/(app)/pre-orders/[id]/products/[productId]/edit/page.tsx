import { PageHeader } from "@/components/page";
import { api, ApiError } from "@/lib/api";
import { notFound } from "next/navigation";
import { updatePreorderProduct } from "../../../../actions";
import { ProductEditor, type ProductEditorValues } from "../../ProductEditor";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string; productId: string }>;
}) {
  const { id, productId } = await params;
  let campaign: {
    vendors: { id: string; nama: string }[];
    paymentScheme?: "DP_PELUNASAN" | "LUNAS";
    dpTipe?: "PERSEN" | "NOMINAL" | null;
    dpPercent?: number | null;
    dpNominal?: string | number | null;
  };
  let product: ProductEditorValues;
  try {
    [campaign, product] = await Promise.all([
      api.get<typeof campaign>(`/pre-orders/${id}`),
      api.get<ProductEditorValues>(`/pre-orders/${id}/products/${productId}`),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: `/pre-orders/${id}?tab=produk`, label: "Produk Batch PO" }} title="Ubah produk" />
      <ProductEditor
        action={updatePreorderProduct.bind(null, id, productId)}
        initial={product}
        vendors={campaign.vendors}
        campaignId={id}
        submitLabel="Simpan perubahan"
        campaignDp={campaign}
      />
    </div>
  );
}
