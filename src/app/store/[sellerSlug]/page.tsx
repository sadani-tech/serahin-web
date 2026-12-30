import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconSprite } from "@/components/revamp/IconSprite";
import { RevampHeader } from "@/components/revamp/RevampHeader";
import { CatalogFilters } from "@/components/CatalogFilters";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog, type PublicCatalogFilter, getPublicStoreProfile } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { formatTanggal } from "@/lib/format";
import { ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

type Params = Promise<{ sellerSlug: string }>;

const NAV_LINKS = [
  { href: "/#kenapa", label: "Kenapa Serahin" },
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
  { href: "/#testimonial", label: "Testimonial" },
  { href: "/#faq", label: "FAQ" },
];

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

export default async function StorePage({ params, searchParams }: { params: Params; searchParams: Promise<{ q?: string; sort?: string }> }) {
  const [{ sellerSlug }, { q, sort }] = await Promise.all([params, searchParams]);
  const [profile, session] = await Promise.all([loadProfile(sellerSlug), getSession()]);
  const filter: PublicCatalogFilter = { seller: profile.slug, q, sort: sort as PublicCatalogFilter["sort"] };
  const filtered = Boolean(q || (sort && sort !== "default"));
  const catalog = toCatalogCards(await getPublicCatalog({ ...filter, page: 1, limit: CATALOG_PAGE_SIZE }));

  return (
    <div className="rv-scope js is-ready">
      <IconSprite />
      <RevampHeader navLinks={NAV_LINKS} loggedIn={Boolean(session)} role={session?.role} />
      <main id="main">
        <section className="store-hero">
          <div className="store-hero__inner">
            {profile.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- logo toko bisa dari S3/CDN eksternal
              <img src={profile.logoUrl} alt={profile.businessName} className="store-avatar" />
            ) : (
              <div className="store-avatar" aria-hidden="true">{profile.businessName.slice(0, 1).toUpperCase()}</div>
            )}
            <div className="store-hero__body">
              <h1 id="k-title" className="store-hero__name">{profile.businessName}</h1>
              {profile.description && <p className="store-hero__desc">{profile.description}</p>}

              <dl className="store-stats">
                <div>
                  <dt>Rating</dt>
                  <dd className={profile.ratingCount > 0 ? undefined : "is-muted"}>
                    {profile.ratingCount > 0 ? <>★ {profile.ratingAverage?.toFixed(1)} <small>({profile.ratingCount})</small></> : "Belum ada rating"}
                  </dd>
                </div>
                <div>
                  <dt>Pesanan selesai</dt>
                  <dd>{profile.completedOrderCount}</dd>
                </div>
                <div>
                  <dt>Produk</dt>
                  <dd>{profile.activeProductCount}</dd>
                </div>
                <div>
                  <dt>Batch PO dibuka</dt>
                  <dd>{profile.openCampaignCount}</dd>
                </div>
                <div>
                  <dt>Bergabung</dt>
                  <dd>{formatTanggal(profile.registeredAt)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="store-products" aria-label={`Produk yang sedang dijual ${profile.businessName}`}>
          <div className="k-shop__inner">
            <CatalogFilters
              action={`/store/${profile.slug}`}
              q={q}
              placeholder={`Cari di ${profile.businessName}`}
              resetHref={filtered ? `/store/${profile.slug}` : undefined}
              selects={[{ name: "sort", label: "Urutkan", value: sort, options: CATALOG_SORT_OPTIONS }]}
            />
            {catalog.cards.length === 0 && q ? (
              <p className="k-empty">Tidak ada produk yang cocok dengan “{q}”.</p>
            ) : catalog.cards.length === 0 ? (
              <p className="k-empty">Belum ada Batch PO yang sedang dibuka dari toko ini. Coba lagi nanti.</p>
            ) : (
              <InfiniteCatalog initial={catalog} filter={filter} role={session?.role} storefront />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
