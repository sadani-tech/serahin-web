import Link from "next/link";
import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import { formatTanggal } from "@/lib/format";
import { ActionButton } from "@/components/SubmitButton";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { DataTable, PageHeader } from "@/components/page";
import { Pagination, type PageMeta } from "@/components/Pagination";
import { BroadcastComposer } from "./BroadcastComposer";
import { Status } from "./BroadcastStatus";
import { cancelBroadcast, loadBroadcastOptions, retryBroadcast } from "./actions";

export const dynamic = "force-dynamic";
type Broadcast = { id: string; name: string; purpose: string; subject: string; status: string; recipientCount: number; sentCount: number; failedCount: number; skippedCount: number; createdAt: string; seller?: { businessName: string } | null };
type Seller = { id: string; businessName: string };

export default async function BroadcastPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const [sp, session] = await Promise.all([searchParams, getSession()]);
  if (sp.tab === "baru") {
    const [sellers, options] = await Promise.all([
      session?.role === "ADMIN" ? api.get<{ data: Seller[] }>("/admin/sellers", { status: "ACTIVE", limit: 100 }) : { data: [] },
      session?.role === "SELLER" ? loadBroadcastOptions() : undefined,
    ]);
    return (
      <div className="space-y-5">
        <PageHeader back={{ href: "/broadcast", label: "Broadcast" }} title="Buat broadcast" description="Pilih penerima, tulis pesannya, lalu periksa dulu sebelum email dikirim." />
        <BroadcastComposer sellers={sellers.data.map((seller) => ({ id: seller.id, name: seller.businessName }))} initialOptions={options?.data} />
      </div>
    );
  }
  const history = await api.get<{ data: Broadcast[]; meta: PageMeta }>("/broadcasts", { page: Math.max(1, Number(sp.page) || 1), limit: 20 });
  const create = <LinkButton href="/broadcast?tab=baru">+ Buat broadcast</LinkButton>;
  return (
    <div className="space-y-5">
      <PageHeader title="Broadcast" description="Kirim email ke Buyer berdasarkan Batch PO, produk, dan status pembayarannya." actions={create} />
      <Card>
        {history.data.length === 0 ? <EmptyState title="Belum ada broadcast" description="Kabari Buyer sekaligus, misalnya saat barang siap dilunasi." action={create} /> : (
          <DataTable
            rows={history.data}
            rowKey={(item) => item.id}
            flagged={(item) => item.status === "PARTIAL_FAILED"}
            columns={[
              { key: "nama", header: "Broadcast", mobile: "title", cell: (item) => <><Link href={`/broadcast/${item.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{item.name}</Link><p className="text-xs text-sand-500">{session?.role === "ADMIN" ? `${item.seller?.businessName ?? "Serahin"} · ` : ""}{item.subject}</p></> },
              { key: "status", header: "Status", mobile: "aside", cell: (item) => <Status value={item.status} /> },
              { key: "terkirim", header: "Terkirim", cell: (item) => <><b className="tabular-nums text-sand-900">{item.sentCount} dari {item.recipientCount}</b>{(item.failedCount > 0 || item.skippedCount > 0) && <p className="text-xs text-sand-500">{[item.failedCount > 0 && `${item.failedCount} gagal`, item.skippedCount > 0 && `${item.skippedCount} dilewati`].filter(Boolean).join(", ")}</p>}</> },
              { key: "dibuat", header: "Dibuat", className: "whitespace-nowrap", cell: (item) => formatTanggal(item.createdAt) },
              { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (item) => <BroadcastActions item={item} /> },
            ]}
          />
        )}
      </Card>
      <Pagination meta={history.meta} unit="broadcast" />
    </div>
  );
}

function BroadcastActions({ item }: { item: Broadcast }) {
  const button = "min-h-9 rounded-full px-3.5 text-xs font-bold";
  return <>
    {["READY", "SENDING"].includes(item.status) && <form action={cancelBroadcast.bind(null, item.id)}><ActionButton className={`${button} border border-sand-300 text-sand-700`}>Batalkan</ActionButton></form>}
    {item.status === "PARTIAL_FAILED" && <form action={retryBroadcast.bind(null, item.id)}><ActionButton className={`${button} bg-brand-600 text-white`}>Kirim ulang yang gagal</ActionButton></form>}
  </>;
}
