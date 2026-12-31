"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CatalogQuickAdd } from "@/components/CatalogQuickAdd";
import { UnitPrice } from "@/components/buyer/UnitPrice";
import { VariantName, VariantThumbs } from "@/components/buyer/VariantThumbs";
import { GRID_PHOTO_SIZES, ProductThumb } from "@/components/ProductThumb";
import { Button, LinkButton } from "@/components/ui";
import { cardKey, type CatalogCard, type CatalogCardsPage } from "@/lib/catalog-cards";
import { formatTanggalPendek } from "@/lib/format";
import type { PublicCatalogFilter } from "@/lib/public-catalog";
import { pickPricing, promoCanWin, promoShortText } from "@/lib/quantity-promo";
import { imagesOf } from "@/lib/variant-images";

type Loaded = { cards: CatalogCard[]; page: number };

// Muatan lanjutan disimpan selama aplikasi terbuka, supaya tombol Kembali dari
// detail produk memulihkan panjang daftar dan posisi gulirnya.
const KEEP_MS = 5 * 60 * 1000;
const loadedByFilter = new Map<string, Loaded & { at: number }>();

function restore(key: string, firstPage: number): Loaded {
  const saved = loadedByFilter.get(key);
  return saved && Date.now() - saved.at < KEEP_MS ? saved : { cards: [], page: firstPage };
}

type Props = {
  initial: CatalogCardsPage;
  filter: PublicCatalogFilter;
  role?: string;
  closed?: boolean;
  /** Halaman toko tidak perlu mengulang nama toko di tiap kartu. */
  storefront?: boolean;
};

/** Daftar produk katalog dengan infinite scroll (katalog global, kategori, dan toko). */
export function InfiniteCatalog(props: Props) {
  // Harga reseller hanya untuk Buyer yang masuk, jadi muatannya dipisah dari pengunjung.
  const query = JSON.stringify([props.role ?? "", props.filter]);
  // Filter berubah = daftar baru.
  return <CatalogList key={query} query={query} {...props} />;
}

function CatalogList({ initial, filter, query, role, closed = false, storefront = false }: Props & { query: string }) {
  const [loaded, setLoaded] = useState<Loaded>(() => restore(query, initial.page));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const busyRef = useRef(false);
  const trigger = useRef<HTMLDivElement>(null);
  const more = loaded.page < initial.totalPages;

  const load = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(false);
    try {
      const params = new URLSearchParams({ page: String(loaded.page + 1) });
      for (const [key, value] of Object.entries(filter)) if (value) params.set(key, String(value));
      const response = await fetch(`/api/catalog?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const next = (await response.json()) as CatalogCardsPage;
      const result = { cards: [...loaded.cards, ...next.cards], page: loaded.page + 1 };
      loadedByFilter.set(query, { ...result, at: Date.now() });
      setLoaded(result);
    } catch {
      setError(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [filter, loaded, query]);

  useEffect(() => {
    if (!more || error || !trigger.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void load(); }, { rootMargin: "800px" });
    observer.observe(trigger.current);
    return () => observer.disconnect();
  }, [error, load, more]);

  // Produk bisa bergeser halaman bila katalog berubah saat sedang digulir.
  const cards = [...new Map([...initial.cards, ...loaded.cards].map((card) => [cardKey(card), card])).values()];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((card) => <ProductCard key={cardKey(card)} card={card} role={role} closed={closed} storefront={storefront} />)}
      </div>
      {more ? (
        <div ref={trigger} className="mt-8 grid justify-items-center gap-3 text-center text-sm text-sand-600" data-catalog-more>
          {error && <p role="alert">Produk berikutnya belum dapat dimuat. Periksa koneksi lalu coba lagi.</p>}
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void load()}>{busy ? "Memuat produk…" : error ? "Coba lagi" : "Muat lebih banyak"}</Button>
        </div>
      ) : initial.totalPages > 1 && <p className="mt-8 text-center text-sm text-sand-500">Semua {cards.length} produk sudah ditampilkan.</p>}
    </>
  );
}

function ProductCard({ card: { campaign, variant }, role, closed, storefront }: { card: CatalogCard; role?: string; closed: boolean; storefront: boolean }) {
  const [picked, setPicked] = useState("");
  const image = imagesOf(variant.gambarWarna, picked)[0] ?? variant.gambarUrl;
  const detailHref = variant.productSlug ? `/store/${campaign.seller.slug}/produk/${variant.productSlug}?${new URLSearchParams({ variant: variant.id, ...(picked && { pilihan: picked }) })}` : `/po/${campaign.formToken}`;
  const pricing = { price: variant.harga, ...pickPricing(variant) };
  const promo = !closed && promoCanWin(pricing) ? promoShortText(variant) : null;
  const soldOut = !closed && variant.sisa <= 0;
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm transition hover:border-sand-300 hover:shadow-md">
      <Link href={detailHref} tabIndex={-1} aria-hidden="true" className="relative block aspect-square overflow-hidden bg-sand-100">
        <ProductThumb key={image} size={400} sizes={GRID_PHOTO_SIZES} src={image} alt={variant.namaVarian} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" iconClassName="h-12 w-12" />
        {variant.label && <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-sun-300 px-2.5 py-1 text-xs font-bold text-sand-900">{variant.label}</span>}
        <VariantName>{picked}</VariantName>
      </Link>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <VariantThumbs product={variant.namaVarian} names={variant.warna} images={variant.gambarWarna} selected={picked} onSelect={setPicked} />
        <p className="truncate text-xs text-sand-500">{!storefront && <><Link href={`/store/${campaign.seller.slug}`} className="-my-1.5 inline-block py-1.5 font-bold text-sand-700 hover:text-brand-700 hover:underline">{campaign.seller.businessName}</Link> · </>}{campaign.namaProduk}</p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-sand-900 sm:text-base"><Link href={detailHref} className="hover:text-brand-700">{variant.namaVarian}</Link></h3>
        <UnitPrice price={variant.harga} resellerPrice={closed ? null : variant.hargaReseller} />
        {promo && <p className="mt-1 text-xs font-bold text-accent-700">{promo}</p>}
        <p className="mt-1 text-xs leading-5 text-sand-500">
          {closed ? `Ditutup ${formatTanggalPendek(campaign.tanggalTutup)}` : (
            <>
              <span className={soldOut ? "font-bold text-rose-700" : variant.sisa <= 10 ? "font-bold text-accent-700" : ""}>{soldOut ? "Kuota habis" : `Sisa ${variant.sisa}`}</span>
              {" · "}Tutup {formatTanggalPendek(campaign.tanggalTutup)}
            </>
          )}
        </p>
        <div className="mt-auto flex items-center gap-2 pt-3">
          <LinkButton href={detailHref} variant={closed || soldOut ? "secondary" : "primary"} className="min-h-10 flex-1">{closed || soldOut ? "Lihat" : "Beli"}</LinkButton>
          {!closed && !soldOut && (
            <CatalogQuickAdd
              role={role}
              picked={picked}
              event={{ salesEventId: campaign.id, eventTitle: campaign.namaProduk, formToken: campaign.formToken, sellerId: campaign.seller.id, sellerName: campaign.seller.businessName, endsAt: campaign.tanggalTutup }}
              item={{ variantId: variant.id, name: variant.namaVarian, ...pricing, image: variant.gambarUrl, colors: variant.warna, colorImages: variant.gambarWarna, sizes: variant.ukuranPilihan, quotaRemaining: variant.sisa }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
