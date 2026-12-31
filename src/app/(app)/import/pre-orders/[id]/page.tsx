import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/page";
import { Card } from "@/components/ui";
import { ImportUploadForm } from "../../ImportUploadForm";

export const dynamic = "force-dynamic";

export default async function ImportToPreorderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let campaign: { id: string; namaProduk: string };
  try {
    campaign = await api.get<{ id: string; namaProduk: string }>(
      `/pre-orders/${id}`,
    );
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader back={{ href: `/pre-orders/${id}`, label: campaign.namaProduk }} title="Impor pesanan" description="Pindahkan pesanan dan pembayaran lama dari Excel ke Batch PO ini." />
      <Card className="p-4 sm:p-6"><ImportUploadForm mode="PESANAN" fixedCampaignId={id} /></Card>
      <p className="text-sm text-sand-500">Datanya hasil unduhan Google Form? <Link href={`/import/legacy/${id}`} className="font-bold text-brand-700 hover:underline">Impor data Google Form</Link></p>
    </div>
  );
}
