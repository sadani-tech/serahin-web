import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { InfiniteCatalog } from "@/components/InfiniteCatalog";
import { IconSprite } from "@/components/revamp/IconSprite";
import { CATALOG_PAGE_SIZE, toCatalogCards } from "@/lib/catalog-cards";
import { getPublicCatalog } from "@/lib/public-catalog";
import { getSession } from "@/lib/session";
import { getBuyerAvatarUrl } from "@/lib/buyer-avatar";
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
  const avatarUrl = await getBuyerAvatarUrl(session);
  return <div className="bg-serahin-dots min-h-full"><PublicHeader loggedIn={Boolean(session)} role={session?.role} name={session?.name} email={session?.email} avatarUrl={avatarUrl} catalogNav /><main className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-brand-700">Katalog Serahin</p><h1 className="mt-2 text-4xl font-extrabold text-sand-900">Kategori {category}</h1><p className="mt-2 text-sand-600">{catalog.meta.total} produk dalam Batch PO aktif.</p><div className="rv-scope js is-loaded mt-8"><IconSprite /><InfiniteCatalog initial={toCatalogCards(catalog)} filter={{ category }} role={session?.role} /></div></main></div>;
}
