import { api } from "@/lib/api";
import { LinkButton } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { PageHeader } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";
import PreorderTable, { type CampaignRow } from "@/components/PreorderTable";
import { CAMPAIGN_STATUS_LABEL } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function PreorderListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status && sp.status in CAMPAIGN_STATUS_LABEL ? sp.status : undefined;
  const { data: campaigns, meta } = await api.get<{ data: CampaignRow[]; meta: PageMeta }>("/pre-orders", {
    search: sp.q,
    status,
    page: Math.max(1, Number(sp.page) || 1),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pre-Order"
        description="Buat dan pantau Batch PO: kuota, pesanan masuk, dan tanggal tutup."
        actions={<LinkButton href="/pre-orders/baru">+ Buat Batch PO</LinkButton>}
      />
      <FilterBar fields={[
        { type: "search", name: "q", placeholder: "Nama Batch PO" },
        { type: "select", name: "status", label: "Status", all: "Semua status", options: Object.entries(CAMPAIGN_STATUS_LABEL).map(([value, label]) => ({ value, label })) },
      ]} />
      <PreorderTable campaigns={campaigns} filtered={!!(sp.q || status)} />
      <Pagination meta={meta} unit="Batch PO" />
    </div>
  );
}
