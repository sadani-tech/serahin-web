import { api } from "@/lib/api";
import { DashboardOverview, loadDashboard, type DashboardParams } from "@/components/DashboardOverview";
import { PageHeader } from "@/components/page";
import { LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SellerDashboardPage({ searchParams }: { searchParams: Promise<DashboardParams> }) {
  const sp = await searchParams;
  const [profile, data] = await Promise.all([
    api.get<{ businessName: string; slug: string }>("/seller/profile"),
    loadDashboard(sp),
  ]);
  return (
    <div className="space-y-5">
      <PageHeader
        title={profile.businessName}
        description="Pekerjaan yang menunggu Anda dan ringkasan toko."
        actions={<><LinkButton href={`/store/${encodeURIComponent(profile.slug)}`} variant="secondary">Lihat toko</LinkButton><LinkButton href="/pre-orders/baru">+ Buat Batch PO</LinkButton></>}
      />
      <DashboardOverview {...data} />
    </div>
  );
}
