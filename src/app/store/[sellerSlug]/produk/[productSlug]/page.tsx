import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { PageIcon } from "@/components/page";
import { PublicFooter } from "@/components/PublicFooter";
import { RichText } from "@/components/RichText";
import { isRichTextEmpty } from "@/lib/sanitize";
import { getPublicProduct } from "@/lib/public-product";
import { getSession } from "@/lib/session";
import { galleryOf } from "@/lib/variant-images";
import { ApiError } from "@/lib/api";
import { ProductDetailClient } from "./ProductDetailClient";

type Params = Promise<{ sellerSlug: string; productSlug: string }>;
type SearchParams = Promise<{ variant?: string; pilihan?: string }>;

async function load(params: Params) {
  const { sellerSlug, productSlug } = await params;
  try { return await getPublicProduct(sellerSlug, productSlug); }
  catch (error) { if (error instanceof ApiError && error.status === 404) notFound(); throw error; }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await load(params);
  const title = product.seoTitle || product.name;
  const description = product.seoDescription || `Pesan ${product.name} melalui Batch PO Serahin.`;
  const productImages = product.variants.flatMap((variant) => galleryOf(variant.images, variant.colorImages)).slice(0, 1);
  const images = productImages.length > 0 ? productImages : ["/opengraph-image"];
  return {
    title,
    description,
    alternates: { canonical: `/store/${product.seller.slug}/produk/${product.canonicalSlug}` },
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [product, session, query] = await Promise.all([
    load(params),
    getSession(),
    searchParams,
  ]);
  const requested = (await params).productSlug;
  if (product.redirected && product.canonicalSlug !== requested) permanentRedirect(`/store/${product.seller.slug}/produk/${product.canonicalSlug}`);
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/store/${product.seller.slug}/produk/${product.canonicalSlug}`;
  const productJsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: product.name,
    url: canonicalUrl,
    description: product.seoDescription ?? undefined,
    image: product.variants.flatMap((variant) => galleryOf(variant.images, variant.colorImages)),
    brand: { "@type": "Brand", name: product.seller.businessName },
    offers: product.variants.flatMap((variant) => (variant.offerings?.length ? variant.offerings : variant.offering ? [variant.offering] : []).map((offering) => ({
      "@type": "Offer", priceCurrency: "IDR", price: offering.price,
      url: canonicalUrl,
      sku: variant.sku ?? undefined,
      seller: { "@type": "Organization", name: product.seller.businessName },
      availability: offering.orderable && offering.quotaRemaining > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    }))),
  };
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft max-lg:pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <BuyerHeader />
      <main id="main" className="dashboard-main mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 lg:py-6">
        <Link href={`/store/${product.seller.slug}`} className="-ml-1 mb-3 inline-flex min-h-8 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-900"><PageIcon name="back" className="h-4 w-4" />Produk lain dari toko ini</Link>
        <ProductDetailClient
          product={product}
          initialVariantId={query.variant}
          initialColor={query.pilihan}
          role={session?.role}
          description={product.description && !isRichTextEmpty(product.description) ? <RichText html={product.description} /> : undefined}
        />
      </main>
      <PublicFooter />
    </div>
  );
}
