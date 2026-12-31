import { api } from "@/lib/api";
import { formatTanggal } from "@/lib/format";
import type { BuyerReseller } from "@/lib/reseller";
import { LeaveResellerButton } from "@/components/buyer/LeaveResellerButton";
import { PageHeader, Pill } from "@/components/page";
import { Card, EmptyState, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

const ORDER = { ACTIVE: 0, PENDING: 1, REJECTED: 2, ENDED: 3 };
const STATUS = {
  ACTIVE: { label: "Reseller aktif", tone: "good" },
  PENDING: { label: "Menunggu jawaban", tone: "warn" },
  REJECTED: { label: "Belum disetujui", tone: "muted" },
  ENDED: { label: "Berakhir", tone: "muted" },
} as const;

function detailOf(row: BuyerReseller): string {
  if (row.status === "PENDING") return `Diajukan ${formatTanggal(row.requestedAt)}. Jawabannya dikirim ke email Anda.`;
  if (row.status === "ACTIVE") {
    if (!row.seller.isActive) return "Toko ini sedang tidak aktif.";
    return row.productCount > 0 ? `${row.productCount} produk dengan harga reseller sedang dibuka.` : "Belum ada produk dengan harga reseller yang sedang dibuka.";
  }
  return [
    row.decisionReason && `Alasan toko: “${row.decisionReason}”.`,
    row.reapplyAt ? `Bisa mengajukan lagi mulai ${formatTanggal(row.reapplyAt)}.` : "Anda bisa mengajukan lagi.",
  ].filter(Boolean).join(" ");
}

export default async function BuyerResellerPage() {
  const rows = (await api.get<BuyerReseller[]>("/buyer/resellers")).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Reseller" description="Toko yang memberi Anda harga khusus. Anda bisa menjadi reseller di banyak toko." actions={rows.length > 0 && <LinkButton href="/store" variant="secondary">Cari toko</LinkButton>} />
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Anda belum menjadi reseller" description="Buka halaman toko, lalu pilih Ajukan jadi reseller. Toko juga bisa menunjuk Anda langsung." action={<LinkButton href="/store">Cari toko</LinkButton>} />
        ) : (
          <ul className="divide-y divide-sand-100">
            {rows.map((row) => {
              const { slug, businessName, logoUrl, isActive } = row.seller;
              const open = row.status === "ACTIVE" || row.status === "PENDING";
              return (
                <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- logo toko bisa dari S3/CDN eksternal
                    <img src={logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full bg-white object-cover ring-1 ring-sand-200" />
                  ) : (
                    <span aria-hidden="true" className="font-head grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{businessName.slice(0, 1).toUpperCase()}</span>
                  )}
                  <div className="min-w-0 flex-1 basis-52">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="break-words text-sand-900">{businessName}</b><Pill tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Pill></p>
                    <p className="mt-0.5 text-sm leading-6 text-sand-600">{detailOf(row)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {open && <LeaveResellerButton id={row.id} storeSlug={slug} storeName={businessName} pending={row.status === "PENDING"} />}
                    {isActive && (open || !row.reapplyAt) && <LinkButton href={open ? `/store/${slug}` : `/store/${slug}?reseller=1`} variant={row.status === "ACTIVE" ? "primary" : "secondary"} className="min-h-10">{open ? "Buka toko" : "Ajukan lagi"}</LinkButton>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </main>
  );
}
