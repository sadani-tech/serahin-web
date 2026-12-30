import type { Metadata } from "next";
import Link from "next/link";
import { IconSprite, Icon } from "@/components/revamp/IconSprite";
import { RevampHeader } from "@/components/revamp/RevampHeader";
import { CatalogFilters } from "@/components/CatalogFilters";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog, type PublicCatalogFilter } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { publicSite } from "@/lib/public-site";
import { ToastFeedback } from "@/components/Toast";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk Pre-Order — Serahin",
  description:
    "Jelajahi Batch PO aktif, pilih produk, buat pesanan, dan bayar secara aman melalui Serahin.",
  alternates: { canonical: "/catalog" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "/catalog",
    siteName: "Serahin",
    title: "Serahin — Katalog Produk Pre-Order",
    description:
      "Temukan produk pre-order aktif dan selesaikan pesanan dari satu tempat.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Serahin — Pre-Order Lebih Rapi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Serahin — Katalog Produk Pre-Order",
    description: "Temukan produk pre-order aktif dan pesan dari satu tempat.",
    images: [{ url: "/twitter-image", alt: "Serahin — Pre-Order Lebih Rapi" }],
  },
};

type HomeSearchParams = {
  campaign?: string;
  seller?: string;
  category?: string;
  q?: string;
  sort?: string;
  /** "closed" = tampilkan PO yang sudah ditutup (dulu halaman /arsip terpisah) — v2.3.9 tetap di /catalog, cuma filter. */
  status?: string;
};

const NAV_LINKS = [
  { href: "/#kenapa", label: "Kenapa Serahin" },
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
  { href: "/#testimonial", label: "Testimonial" },
  { href: "/#faq", label: "FAQ" },
];

function categoryHref(params: HomeSearchParams, category: string | null) {
  const query = new URLSearchParams();
  if (params.campaign) query.set("campaign", params.campaign);
  if (params.seller) query.set("seller", params.seller);
  if (category) query.set("category", category);
  if (params.q) query.set("q", params.q);
  if (params.sort) query.set("sort", params.sort);
  if (params.status) query.set("status", params.status);
  const value = query.toString();
  return value ? `/catalog?${value}#catalog` : "/catalog#catalog";
}

/** Toggle href tab "Sedang Dibuka" / "PO Ditutup" — tetap di /catalog, filter lewat query `status`. */
function statusHref(params: HomeSearchParams, status: "open" | "closed") {
  const query = new URLSearchParams();
  if (params.campaign) query.set("campaign", params.campaign);
  if (params.seller) query.set("seller", params.seller);
  if (params.category) query.set("category", params.category);
  if (params.q) query.set("q", params.q);
  if (params.sort) query.set("sort", params.sort);
  if (status === "closed") query.set("status", "closed");
  const value = query.toString();
  return value ? `/catalog?${value}#catalog` : "/catalog#catalog";
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const params = await searchParams;
  const showClosed = params.status === "closed";
  const filter: PublicCatalogFilter = {
    campaign: params.campaign,
    seller: params.seller,
    category: params.category,
    q: params.q,
    sort: params.sort as PublicCatalogFilter["sort"],
    archive: showClosed,
  };
  const [session, catalogResult] = await Promise.all([
    getSession(),
    getPublicCatalog({ ...filter, page: 1, limit: CATALOG_PAGE_SIZE }).then(
      (data) => ({ data, error: null }),
      () => ({ data: null, error: "Katalog belum dapat dimuat. Silakan coba lagi." }),
    ),
  ]);
  const catalog = catalogResult.data;
  const hasFilter = Boolean(params.campaign || params.seller || params.category || params.q || (params.sort && params.sort !== "default"));
  const resetHref = showClosed ? "/catalog?status=closed#catalog" : "/catalog#catalog";

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: publicSite.legalName,
    url: publicSite.url,
    email: publicSite.email,
    telephone: publicSite.phoneHref,
    address: publicSite.location,
    brand: { "@type": "Brand", name: publicSite.name },
  };

  return (
    <div className="rv-scope js is-loaded">
      <IconSprite />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <RevampHeader navLinks={NAV_LINKS} loggedIn={Boolean(session)} role={session?.role} />

      <main id="main" className="k-main">
        <div className="k-stage">
          {/* ===== Katalog hero ===== */}
          <section className="k-hero" id="top" aria-labelledby="k-title">
            <div className="k-hero__bg" aria-hidden="true"><span /><span /><span /><span /></div>
            <div className="k-hero__inner">
              <div className="k-hero__copy">
                <p className="k-hero__status"><span className="k-hero__dot" aria-hidden="true" />{showClosed ? "PO Ditutup" : "Sedang Dibuka"}</p>
                <h1 className="k-hero__title" id="k-title">Semua Batch PO</h1>
              </div>
              <div className="k-hero__side">
                <div className="k-tabs" role="tablist" aria-label="Status Batch PO" data-active={showClosed ? 1 : 0}>
                  <span className="k-tabs__indicator" aria-hidden="true" />
                  <Link href={statusHref(params, "open")} className="k-tabs__btn" role="tab" aria-selected={!showClosed}>Sedang Dibuka</Link>
                  <Link href={statusHref(params, "closed")} className="k-tabs__btn" role="tab" aria-selected={showClosed}>PO Ditutup</Link>
                </div>
                <p className="k-hero__desc">{showClosed ? "Koleksi Batch PO yang sudah ditutup — tetap bisa dilihat sebagai referensi, tapi belum bisa dimasukkan ke keranjang." : "Temukan produk dari Seller pilihan, cek kuota yang tersedia, lalu pilih Batch PO yang paling cocok untuk Anda."}</p>
              </div>
            </div>
          </section>

          {/* ===== Products ===== */}
          <section className="k-shop" aria-label="Daftar produk">
            <div className="k-shop__inner">
              <div className="k-toolbar">
                <div className="k-cats" role="group" aria-label="Kategori produk">
                  <Link href={categoryHref(params, null)} className="k-chip" aria-pressed={!params.category}>Semua Produk</Link>
                  {catalog?.filters.categories.map((category) => (
                    <Link key={category} href={categoryHref(params, category)} className="k-chip" aria-pressed={params.category === category}>
                      {category}
                    </Link>
                  ))}
                </div>
              </div>

              <CatalogFilters
                action="/catalog"
                q={params.q}
                placeholder="Cari produk atau Batch PO"
                keep={{ category: params.category, status: params.status }}
                resetHref={hasFilter ? resetHref : undefined}
                selects={[
                  { name: "sort", label: "Urutkan", value: params.sort, options: CATALOG_SORT_OPTIONS },
                  { name: "seller", label: "Seller", value: params.seller, options: [{ value: "", label: "Semua Seller" }, ...(catalog?.filters.sellers.map((seller) => ({ value: seller.slug, label: seller.label })) ?? [])] },
                  { name: "campaign", label: "Batch PO", value: params.campaign, options: [{ value: "", label: "Semua Batch PO" }, ...(catalog?.filters.campaigns.map((campaign) => ({ value: campaign.id, label: campaign.label })) ?? [])] },
                ]}
              />

              <ToastFeedback error={catalogResult.error} />

              {catalog && !(session?.role === "BUYER") && (
                <aside className="k-alert" aria-labelledby="k-alert-title">
                  <span className="k-alert__icon"><Icon name="info" /></span>
                  <div className="k-alert__copy">
                    <p className="k-alert__title" id="k-alert-title">Masuk sebagai buyer, untuk pengalaman lebih nyaman</p>
                    <p className="k-alert__text">Kalau masuk sebagai Buyer, semua pesananmu terkumpul di satu tempat, jadi kamu tidak perlu mencari tautan pesanan satu per satu.</p>
                  </div>
                  <Link href="/account/login" className="btn btn--ghost btn--sm"><span>Masuk</span><span className="btn__icon"><Icon name="arrow" /></span></Link>
                </aside>
              )}

              {!catalog ? (
                <div className="k-state k-state--error">
                  <span className="k-state__icon"><Icon name="signal-off" /></span>
                  <p className="k-state__title">Katalog belum bisa dimuat</p>
                  <p className="k-state__text">Sepertinya ada kendala koneksi atau server sedang sibuk. Coba muat ulang halaman ini sebentar lagi.</p>
                  <Link href="/catalog" className="btn btn--primary btn--sm"><span>Muat Ulang</span><span className="btn__icon"><Icon name="arrow" /></span></Link>
                </div>
              ) : catalog.campaigns.length === 0 ? (
                <p className="k-empty">Belum ada produk yang cocok. Coba pilih kategori atau filter lain.</p>
              ) : (
                <InfiniteCatalog initial={toCatalogCards(catalog)} filter={filter} role={session?.role} closed={showClosed} />
              )}
            </div>
          </section>
        </div>
      </main>

    </div>
  );
}
