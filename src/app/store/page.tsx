import type { Metadata } from "next";
import Link from "next/link";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { CatalogFilters } from "@/components/CatalogFilters";
import { Pagination } from "@/components/Pagination";
import { PageHeader } from "@/components/page";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { getPublicStores } from "@/lib/public-catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Toko — Serahin",
  description: "Temukan toko pre-order di Serahin, lihat produknya, atau ajukan diri menjadi reseller.",
  alternates: { canonical: "/store" },
};

export default async function StoresPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page } = await searchParams;
  const { stores, meta } = await getPublicStores({ q, page: Math.max(1, Math.floor(Number(page)) || 1) });

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main id="main" className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <PageHeader title="Daftar toko" description="Buka halaman toko untuk melihat produknya atau mengajukan diri jadi reseller." />
        <CatalogFilters action="/store" q={q} placeholder="Cari nama toko" searchLabel="Cari toko" />
        {stores.length === 0 ? (
          <Card><EmptyState title={q ? `Tidak ada toko yang cocok dengan “${q}”` : "Belum ada toko"} description={q ? "Coba kata lain." : undefined} action={q ? <LinkButton href="/store" variant="secondary">Tampilkan semua toko</LinkButton> : undefined} /></Card>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {stores.map((store) => (
              <li key={store.slug}>
                <Link href={`/store/${store.slug}`} className="flex h-full items-start gap-3.5 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm transition hover:border-sand-300 hover:shadow-md">
                  {store.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- logo toko bisa dari S3/CDN eksternal
                    <img src={store.logoUrl} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full bg-white object-cover ring-1 ring-sand-200" />
                  ) : (
                    <span aria-hidden="true" className="font-head flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-800">{store.businessName.slice(0, 1).toUpperCase()}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-base font-extrabold text-sand-900">{store.businessName}</h2>
                    {store.description && <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-sand-600">{store.description}</p>}
                    <p className="mt-1.5 text-sm text-sand-500">
                      {store.openCampaignCount > 0 ? <b className="text-brand-700">{store.openCampaignCount} Batch PO dibuka</b> : "Belum ada PO dibuka"}
                      {store.acceptsResellers && " · Menerima reseller"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination meta={meta} unit="toko" />
      </main>
    </div>
  );
}
