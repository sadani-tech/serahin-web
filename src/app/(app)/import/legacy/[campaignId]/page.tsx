import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/page";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { LegacyUploadForm } from "./LegacyUploadForm";

export const dynamic = "force-dynamic";

export default async function LegacyImportPage({
  params,
}: {
  params: Promise<{ campaignId: string }>;
}) {
  const { campaignId } = await params;
  let campaign: { id: string; namaProduk: string; variants: unknown[] };
  try {
    campaign = await api.get(`/pre-orders/${campaignId}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const jumlahVarian = campaign.variants.length;

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: `/import/pre-orders/${campaignId}`, label: "Impor pesanan" }} title="Impor data Google Form" description={`Untuk file unduhan Google Form dengan nama dan nomor dalam satu kolom. Tujuan: ${campaign.namaProduk}.`} />
      <Card className="p-4 sm:p-6">
        {jumlahVarian === 0
          ? <EmptyState title="Batch PO ini belum punya produk" description="Tambahkan produknya dulu supaya pesanan bisa dicocokkan." action={<LinkButton href={`/pre-orders/${campaignId}?tab=produk`}>Tambah produk</LinkButton>} />
          : <LegacyUploadForm campaignId={campaignId} />}
      </Card>
    </div>
  );
}
