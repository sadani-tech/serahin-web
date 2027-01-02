import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { ChatButtons } from "@/components/chat/ChatButtons";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { CatalogFilters } from "@/components/CatalogFilters";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog, type PublicCatalogFilter, getPublicStoreProfile } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { formatTanggalPendek } from "@/lib/format";
import { ApiError } from "@/lib/api";
import { StoreReseller } from "./StoreReseller";

export const dynamic = "force-dynamic";

type Params = Promise<{ sellerSlug: string }>;

async function loadProfile(sellerSlug: string) {
  try {
    return await getPublicStoreProfile(sellerSlug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { sellerSlug } = await params;
  const profile = await loadProfile(sellerSlug);
  const title = `${profile.businessName} — Toko Serahin`;
  const description = profile.description?.slice(0, 160) || `Jelajahi seluruh Batch PO yang sedang dibuka ${profile.businessName} di Serahin.`;
  return {
    title,
    description,
    alternates: { canonical: `/store/${profile.slug}` },
    openGraph: { title, description, images: profile.logoUrl ? [profile.logoUrl] : ["/opengraph-image"] },
  };
}

export default async function StorePage({ params, searchParams }: { params: Params; searchParams: Promise<{ q?: string; sort?: string; reseller?: string }> }) {
  const [{ sellerSlug }, { q, sort, reseller }] = await Promise.all([params, searchParams]);
  const [profile, session] = await Promise.all([loadProfile(sellerSlug), getSession()]);
  const filter: PublicCatalogFilter = { seller: profile.slug, q, sort: sort as PublicCatalogFilter["sort"] };
  const filtered = Boolean(q || (sort && sort !== "default"));
  const catalog = toCatalogCards(await getPublicCatalog({ ...filter, page: 1, limit: CATALOG_PAGE_SIZE }));

  const facts = [
    profile.ratingCount > 0 ? `★ ${profile.ratingAverage?.toFixed(1)} dari ${profile.ratingCount} ulasan` : null,
    profile.completedOrderCount > 0 ? `${profile.completedOrderCount} pesanan selesai` : null,
    `${profile.activeProductCount} produk`,
    `Bergabung ${formatTanggalPendek(profile.registeredAt)}`,
  ].filter(Boolean);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main id="main" className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <section className="flex items-start gap-4 rounded-2xl max-lg:flex-wrap border border-sand-200 bg-gradient-to-br from-brand-50 via-white to-sun-50 p-4 shadow-sm sm:gap-5 sm:p-6">
          {profile.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo toko bisa dari S3/CDN eksternal
            <img src={profile.logoUrl} alt="" className="h-16 w-16 shrink-0 rounded-full bg-white object-cover ring-1 ring-sand-200 sm:h-20 sm:w-20" />
          ) : (
            <span aria-hidden="true" className="font-head flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-800 sm:h-20 sm:w-20">{profile.businessName.slice(0, 1).toUpperCase()}</span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-sand-900 sm:text-[1.75rem]">{profile.businessName}</h1>
            {profile.description && <p className="mt-1 max-w-2xl text-sm leading-6 text-sand-600">{profile.description}</p>}
            <p className="mt-2 text-sm leading-6 text-sand-500">{facts.join(" · ")}</p>
          </div>
          <ChatButtons store={profile} role={session?.role} className="max-lg:w-full lg:ml-auto lg:shrink-0 lg:self-center" />
        </section>

        {(!session || session.role === "BUYER") && (
          <StoreReseller
            store={{ slug: profile.slug, name: profile.businessName }}
            loggedIn={Boolean(session)}
            accepts={profile.acceptsResellers}
            membership={profile.reseller}
            openForm={reseller === "1"}
          />
        )}

        <CatalogFilters
          action={`/store/${profile.slug}`}
          q={q}
          placeholder={`Cari di ${profile.businessName}`}
          resetHref={filtered ? `/store/${profile.slug}` : undefined}
          selects={[{ name: "sort", label: "Urutkan", value: sort, options: CATALOG_SORT_OPTIONS }]}
        />
        {catalog.cards.length === 0 ? (
          <Card><EmptyState title={q ? `Tidak ada produk yang cocok dengan “${q}”` : "Belum ada Batch PO yang dibuka"} description={q ? "Coba kata lain atau hapus filternya." : "Toko ini belum membuka pre-order baru. Coba lagi nanti."} action={q ? undefined : <LinkButton href="/store" variant="secondary">Lihat toko lain</LinkButton>} /></Card>
        ) : (
          <InfiniteCatalog initial={catalog} filter={filter} role={session?.role} storefront />
        )}
      </main>
    </div>
  );
}
