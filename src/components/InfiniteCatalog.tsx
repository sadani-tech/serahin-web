"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CatalogQuickAdd } from "@/components/CatalogQuickAdd";
import { ProductImage } from "@/components/ProductImage";
import { Icon } from "@/components/revamp/IconSprite";
import { cardKey, type CatalogCard, type CatalogCardsPage } from "@/lib/catalog-cards";
import { PAYMENT_SCHEME_LABEL } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import type { PublicCatalogFilter } from "@/lib/public-catalog";
import { pickPromo, promoText } from "@/lib/quantity-promo";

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
  /** Halaman toko tidak perlu mengulang nama toko dan tanggal di tiap kartu. */
  storefront?: boolean;
};

/** Daftar produk katalog dengan infinite scroll (katalog global, kategori, dan toko). */
export function InfiniteCatalog(props: Props) {
  const query = JSON.stringify(props.filter);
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
      <div className="k-grid">
        {cards.map((card) => <ProductCard key={cardKey(card)} card={card} role={role} closed={closed} storefront={storefront} />)}
      </div>
      {more ? (
        <div ref={trigger} className="k-more" data-catalog-more>
          {error && <p role="alert">Produk berikutnya belum dapat dimuat. Periksa koneksi lalu coba lagi.</p>}
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void load()}>
            <span>{busy ? "Memuat produk…" : error ? "Coba lagi" : "Muat lebih banyak"}</span>
          </button>
        </div>
      ) : initial.totalPages > 1 && <p className="k-more">Semua {cards.length} produk sudah ditampilkan.</p>}
    </>
  );
}

function ProductCard({ card: { campaign, variant }, role, closed, storefront }: { card: CatalogCard; role?: string; closed: boolean; storefront: boolean }) {
  const detailHref = variant.productSlug ? `/store/${campaign.seller.slug}/produk/${variant.productSlug}?variant=${encodeURIComponent(variant.id)}` : `/po/${campaign.formToken}`;
  return (
    <article className="pcard">
      <div className="pcard__media">
        {closed && <span className="pcard__tag">PO Ditutup</span>}
        <ProductImage src={variant.gambarUrl} alt={variant.namaVarian} className="h-full w-full object-cover" />
      </div>
      <div className="pcard__body">
        <p className="pcard__seller">{storefront ? campaign.namaProduk : `${campaign.seller.businessName} · ${campaign.namaProduk}`}</p>
        <h3 className="pcard__name">{variant.namaVarian}</h3>
        {variant.label && (
          <span className="mt-1 inline-flex w-fit items-center rounded-full bg-accent-100 px-2 py-1 text-[0.6rem] font-extrabold uppercase tracking-wide text-accent-800 ring-1 ring-accent-200">
            {variant.label}
          </span>
        )}
        <div className="pcard__row">
          <p className="pcard__price">{formatRupiah(variant.harga)}</p>
          <span className={`pcard__meta${variant.sisa > 0 && variant.sisa <= 10 ? " pcard__meta--low" : ""}`}>
            {variant.sisa > 0 ? `Sisa ${variant.sisa} pcs` : "Kuota habis"}
          </span>
        </div>
        {promoText(variant) ? <p className="text-xs font-semibold text-emerald-700">Promo Batch PO: {promoText(variant)}</p> : null}
        <div className="pcard__actions">
          <Link href={detailHref} className="pcard__buy">{closed ? "Detail Produk" : "Beli Produk"}</Link>
          {!closed && (
            <CatalogQuickAdd
              role={role}
              detailHref={detailHref}
              event={{ salesEventId: campaign.id, eventTitle: campaign.namaProduk, formToken: campaign.formToken, sellerId: campaign.seller.id, sellerName: campaign.seller.businessName, endsAt: campaign.tanggalTutup }}
              item={{ variantId: variant.id, name: `${campaign.namaProduk} — ${variant.namaVarian}`, price: variant.harga, ...pickPromo(variant), image: variant.gambarUrl, colors: variant.warna, sizes: variant.ukuranPilihan, quotaRemaining: variant.sisa }}
            />
          )}
        </div>
        {!storefront && <p className="pcard__date"><Icon name="calendar" />{PAYMENT_SCHEME_LABEL[campaign.paymentScheme]} · Tutup PO: {formatTanggal(campaign.tanggalTutup)}</p>}
      </div>
    </article>
  );
}
