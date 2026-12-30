import type { PublicCatalogCampaign, PublicCatalogResponse } from "@/lib/public-catalog";

/** Jumlah produk per muatan infinite scroll — habis dibagi 2, 3, dan 4 kolom. */
export const CATALOG_PAGE_SIZE = 12;

export const CATALOG_SORT_OPTIONS = [
  { value: "default", label: "Rekomendasi" },
  { value: "name", label: "Nama (A-Z)" },
  { value: "price_asc", label: "Harga: Termurah" },
  { value: "price_desc", label: "Harga: Termahal" },
];

export type CatalogCard = {
  campaign: Omit<PublicCatalogCampaign, "variants" | "deskripsi">;
  variant: PublicCatalogCampaign["variants"][number];
};

export type CatalogCardsPage = { cards: CatalogCard[]; page: number; totalPages: number; total: number };

export const cardKey = ({ campaign, variant }: CatalogCard) => `${campaign.id}-${variant.id}`;

export function toCatalogCards({ campaigns, meta }: PublicCatalogResponse): CatalogCardsPage {
  return {
    // Deskripsi panjang tidak dipakai kartu; jangan ikut dikirim ke browser.
    cards: campaigns.flatMap(({ variants, deskripsi: _d, ...campaign }) =>
      variants.map((variant) => ({ campaign, variant: { ...variant, deskripsi: null } }))),
    page: meta.page,
    totalPages: meta.totalPages,
    total: meta.total,
  };
}
