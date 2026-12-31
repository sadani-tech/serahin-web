import { api } from "@/lib/api";
import { PageHeader, TaskList } from "@/components/page";
import SellersDirectory from "./SellersDirectory";
import { PhoneChangeRequests, type PhoneChangeRequest } from "./PhoneChangeRequests";

export const dynamic = "force-dynamic";

export default async function SellersPage({ searchParams }: { searchParams: Promise<{ search?: string; status?: string; page?: string; limit?: string; sort?: string; order?: string }> }) {
  const [sp, requests, overview] = await Promise.all([
    searchParams,
    api.get<PhoneChangeRequest[]>("/sellers/phone-change-requests"),
    api.get<{ sellers: Record<string, number> }>("/platform/overview"),
  ]);
  const pending = overview.sellers.PENDING_APPROVAL ?? 0;
  return (
    <div className="space-y-5">
      <PageHeader title="Penjual" description="Periksa pengajuan toko baru dan pantau aktivitas setiap penjual." />
      {sp.status !== "PENDING_APPROVAL" && pending > 0 && (
        <TaskList
          title="Perlu keputusan Anda"
          doneTitle=""
          tasks={[{ key: "pending", icon: "users", title: `${pending} pengajuan toko menunggu persetujuan`, description: "Periksa data usaha dan KTP sebelum toko bisa berjualan.", href: "/penjual?status=PENDING_APPROVAL", cta: "Periksa" }]}
        />
      )}
      {requests.length > 0 && <PhoneChangeRequests requests={requests} />}
      <SellersDirectory sp={sp} />
    </div>
  );
}
