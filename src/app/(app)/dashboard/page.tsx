import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { DashboardOverview, loadDashboard, type DashboardParams } from "@/components/DashboardOverview";
import { PageHeader } from "@/components/page";
import { LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<DashboardParams> }) {
  const data = await loadDashboard(await searchParams).catch((error) => {
    if (error instanceof ApiError && error.status === 401) redirect("/login?callbackUrl=%2Fdashboard");
    throw error;
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" description="Pekerjaan yang menunggu dan ringkasan semua toko." actions={<LinkButton href="/pre-orders/baru">+ Buat Batch PO</LinkButton>} />
      <DashboardOverview {...data} admin />
    </div>
  );
}
