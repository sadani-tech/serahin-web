import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/page";
import { ORDER_STATUS_LABEL } from "@/lib/domain";
import type { OrderStatus } from "@/lib/types";
import { LegacyPreview, type LegacyPreviewRow } from "./LegacyPreview";

export const dynamic = "force-dynamic";

type LegacyDraftResponse = {
  draft: { id: string; namaFile: string; targetCampaignId: string };
  data: {
    dpNominal: number;
    defaultStatus: OrderStatus;
    verifikasi: string;
    rows: LegacyPreviewRow[];
  };
  variants: { id: string; namaVarian: string }[];
};

export default async function LegacyPreviewPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  const { draftId } = await params;

  let res: LegacyDraftResponse;
  try {
    res = await api.get<LegacyDraftResponse>(`/import/legacy/draft/${draftId}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const { draft, data, variants } = res;

  return (
    <div className="space-y-5">
      <PageHeader back={{ href: `/import/legacy/${draft.targetCampaignId}`, label: "Impor data Google Form" }} title="Periksa isi file" description={draft.namaFile} />

      <LegacyPreview
        draftId={draftId}
        rows={data.rows}
        variants={variants.map((v) => ({ id: v.id, nama: v.namaVarian }))}
        dpNominal={data.dpNominal}
        defaultStatusLabel={ORDER_STATUS_LABEL[data.defaultStatus]}
      />
    </div>
  );
}
