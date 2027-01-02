import { api } from "@/lib/api";
import type { ChatChannels } from "@/lib/chat";
import type { StoreReseller } from "@/lib/reseller";
import type { PaymentScheme } from "@/lib/types";
import type { PublicVariantOption } from "@/app/po/[token]/PublicOrderForm";

export type PublicCatalogCampaign = {
  id: string;
  formToken: string;
  namaProduk: string;
  deskripsi: string | null;
  paymentScheme: PaymentScheme;
  tanggalTutup: string;
  gatewayEnabled: boolean;
  status: string;
  bukaPesanan: boolean;
  seller: { id: string | null; slug: string; businessName: string };
  variants: PublicVariantOption[];
};

export type PublicCatalogResponse = {
  campaigns: PublicCatalogCampaign[];
  filters: {
    campaigns: Array<{ id: string; label: string }>;
    sellers: Array<{ slug: string; label: string }>;
    categories: string[];
  };
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type PublicCatalogFilter = {
  campaign?: string;
  seller?: string;
  category?: string;
  q?: string;
  sort?: "default" | "name" | "price_asc" | "price_desc";
  archive?: boolean;
};

export function getPublicCatalog(query: PublicCatalogFilter & { page?: number; limit?: number }) {
  return api.get<PublicCatalogResponse>("/public/catalog", query);
}

/** v2.4.1 FR-39.20 — profil toko untuk Portal Toko (`/store/[sellerSlug]`). */
export type PublicStoreProfile = {
  id: string;
  slug: string;
  businessName: string;
  description: string | null;
  logoUrl: string | null;
  registeredAt: string;
  openCampaignCount: number;
  activeProductCount: number;
  completedOrderCount: number;
  ratingAverage: number | null;
  ratingCount: number;
  acceptsResellers: boolean;
  chat: ChatChannels;
  /** Terisi bila yang membuka adalah Buyer yang pernah menjadi atau mengajukan reseller. */
  reseller: StoreReseller | null;
};

export type PublicStoreList = {
  stores: Array<Pick<PublicStoreProfile, "slug" | "businessName" | "description" | "logoUrl" | "acceptsResellers" | "openCampaignCount">>;
  meta: { total: number; page: number; limit: number; totalPages: number };
};

export function getPublicStores(query: { q?: string; page?: number }) {
  return api.get<PublicStoreList>("/public/stores", query);
}

export function getPublicStoreProfile(sellerSlug: string) {
  return api.get<PublicStoreProfile>(`/public/store/${sellerSlug}`);
}

export type PublicTestimonial = {
  id: string;
  customerName: string;
  quote: string;
  rating: number | null;
  verified: boolean;
  seller: { slug: string; businessName: string } | null;
};

export function getPublicTestimonials() {
  return api.get<PublicTestimonial[]>("/public/testimonials");
}
