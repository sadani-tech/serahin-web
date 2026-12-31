import type { Metadata } from "next";
import Link from "next/link";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { CatalogFilters } from "@/components/CatalogFilters";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { CATALOG_PAGE_SIZE, CATALOG_SORT_OPTIONS, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog, type PublicCatalogFilter } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { publicSite } from "@/lib/public-site";
import { ToastFeedback } from "@/components/Toast";
import { PageHeader, Tabs } from "@/components/page";
import { Card, EmptyState, LinkButton } from "@/components/ui";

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

function categoryHref(params: HomeSearchParams, category: string | null) {
  const query = new URLSearchParams();
  if (params.campaign) query.set("campaign", params.campaign);
  if (params.seller) query.set("seller", params.seller);
  if (category) query.set("category", category);
  if (params.q) query.set("q", params.q);
  if (params.sort) query.set("sort", params.sort);
  if (params.status) query.set("status", params.status);
  const value = query.toString();
  return value ? `/catalog?${value}` : "/catalog";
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
  return value ? `/catalog?${value}` : "/catalog";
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
  const selectedStore = params.seller ? catalog?.filters.sellers.find((seller) => seller.slug === params.seller) : undefined;
  const hasFilter = Boolean(params.campaign || params.seller || params.category || params.q || (params.sort && params.sort !== "default"));
  const resetHref = showClosed ? "/catalog?status=closed" : "/catalog";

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
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <BuyerHeader />
      <main id="main" className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <PageHeader
          title={showClosed ? "Batch PO yang sudah ditutup" : "Belanja pre-order"}
          description={<>{showClosed ? "Bisa dilihat sebagai referensi, tetapi belum bisa dipesan lagi." : "Pesan sebelum Batch PO ditutup, lalu pantau sampai barang dikirim."} <Link href="/store" className="whitespace-nowrap font-bold text-brand-700 hover:underline">Lihat daftar toko</Link></>}
          actions={<Tabs label="Status Batch PO" items={[
            { href: statusHref(params, "open"), label: "Sedang dibuka", active: !showClosed },
            { href: statusHref(params, "closed"), label: "Sudah ditutup", active: showClosed },
          ]} />}
        />

        <div className="space-y-3">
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
          {catalog && catalog.filters.categories.length > 0 && (
            <nav aria-label="Kategori produk" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {[null, ...catalog.filters.categories].map((category) => {
                const active = category === null ? !params.category : params.category === category;
                return (
                  <Link key={category ?? ""} href={categoryHref(params, category)} scroll={false} aria-current={active ? "page" : undefined} className={`inline-flex min-h-9 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-bold transition ${active ? "border-brand-600 bg-brand-50 text-brand-800" : "border-sand-200 bg-white text-sand-600 hover:border-sand-400"}`}>
                    {category ?? "Semua kategori"}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        {selectedStore && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-sand-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-sm text-sand-600">Menampilkan produk dari <b className="text-sand-900">{selectedStore.label}</b>.</p>
            <LinkButton href={`/store/${selectedStore.slug}`} variant="secondary">Kunjungi toko</LinkButton>
          </div>
        )}

        <ToastFeedback error={catalogResult.error} />

        {!catalog ? (
          <Card><EmptyState title="Katalog belum bisa dimuat" description="Koneksi terputus atau server sedang sibuk. Coba lagi sebentar lagi." action={<LinkButton href="/catalog">Muat ulang</LinkButton>} /></Card>
        ) : catalog.campaigns.length === 0 ? (
          <Card><EmptyState title={hasFilter ? "Tidak ada produk yang cocok" : showClosed ? "Belum ada Batch PO yang ditutup" : "Belum ada Batch PO yang dibuka"} description={hasFilter ? "Coba kata lain atau hapus filternya." : undefined} action={hasFilter ? <LinkButton href={resetHref} variant="secondary">Hapus filter</LinkButton> : undefined} /></Card>
        ) : (
          <InfiniteCatalog initial={toCatalogCards(catalog)} filter={filter} role={session?.role} closed={showClosed} />
        )}
      </main>
    </div>
  );
}
