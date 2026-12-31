import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import { formatTanggal } from "@/lib/format";
import { PageHeader } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";
import { Card, EmptyState } from "@/components/ui";
import { KritikSaranForm } from "./KritikSaranForm";

export const dynamic = "force-dynamic";

type FeedbackRow = {
  id: string;
  actorType: "ADMIN" | "SELLER";
  actorName: string;
  actorEmail: string | null;
  sellerName: string | null;
  message: string;
  createdAt: string;
};
type Params = { page?: string };

export default async function KritikSaranPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  const isAdmin = session?.role === "ADMIN";

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Kritik & Saran" description={isAdmin ? "Masukan dari semua Seller dan Admin." : "Ada yang membingungkan atau tidak berjalan? Tulisan Anda dibaca langsung oleh tim Serahin."} />
      {isAdmin ? <FeedbackList page={sp.page} /> : <KritikSaranForm />}
    </div>
  );
}

async function FeedbackList({ page: pageParam }: { page?: string }) {
  const page = Math.max(1, Number(pageParam) || 1);
  const res = await api.get<{ data: FeedbackRow[]; meta: PageMeta }>("/feedback", { page, limit: 20 });
  if (res.data.length === 0) return <Card><EmptyState title="Belum ada masukan" /></Card>;

  return (
    <>
      <Card>
        <ul className="divide-y divide-sand-100">
          {res.data.map((row) => (
            <li key={row.id} className="px-4 py-4 sm:px-5">
              <p className="whitespace-pre-wrap text-sm leading-6 text-sand-800">{row.message}</p>
              <p className="mt-2 text-xs text-sand-500"><b className="text-sand-700">{row.sellerName ?? row.actorName}</b>{[row.sellerName ? row.actorName : "Admin", row.actorEmail, formatTanggal(row.createdAt)].filter(Boolean).map((part) => ` · ${part}`).join("")}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Pagination meta={res.meta} unit="masukan" />
    </>
  );
}
