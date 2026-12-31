import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { PageHeader } from "@/components/page";
import { CATALOG_PAGE_SIZE, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { toPublicSlug } from "@/lib/slug";

type Params = Promise<{ categorySlug: string }>;

async function categoryName(categorySlug: string) {
  const catalog = await getPublicCatalog({ page: 1, limit: 48 });
  return catalog.filters.categories.find((category) => toPublicSlug(category) === categorySlug);
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { categorySlug } = await params;
  const category = await categoryName(categorySlug);
  if (!category) return { title: "Kategori tidak ditemukan" };
  return { title: `Produk ${category}`, description: `Jelajahi produk kategori ${category} dalam Batch PO aktif Serahin.`, alternates: { canonical: `/catalog/${categorySlug}` } };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { categorySlug } = await params;
  const category = await categoryName(categorySlug);
  if (!category) notFound();
  const [catalog, session] = await Promise.all([getPublicCatalog({ category, page: 1, limit: CATALOG_PAGE_SIZE }), getSession()]);
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <PageHeader back={{ href: "/catalog", label: "Semua produk" }} title={category} description={`${catalog.meta.total} produk sedang dibuka`} />
        <InfiniteCatalog initial={toCatalogCards(catalog)} filter={{ category }} role={session?.role} />
      </main>
    </div>
  );
}
