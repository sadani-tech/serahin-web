import { api } from "@/lib/api";
import type { ChatStore } from "@/lib/chat";
import type { PaymentScheme } from "@/lib/types";
import type { PromoRule } from "@/lib/quantity-promo";
import type { VariantImages } from "@/lib/variant-images";

export type PublicOffering = {
  salesEventId: string;
  formToken: string;
  eventTitle: string;
  status: string;
  endsAt: string;
  price: number;
  /** Harga khusus bila Buyer yang masuk adalah reseller aktif toko ini. */
  resellerPrice?: number | null;
  promoMinQuantity?: number | null;
  promoRules?: PromoRule[] | null;
  promoDiscountPerUnit?: number | null;
  quotaRemaining: number;
  label: string | null;
  orderable: boolean;
  paymentScheme: PaymentScheme;
};

export type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  canonicalSlug: string;
  redirected: boolean;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  gatewayEnabled: boolean;
  orderable: boolean;
  seller: ChatStore & { id: string; description: string | null; logoUrl: string | null };
  variants: Array<{
    id: string;
    name: string;
    sku: string | null;
    category: string;
    size: string | null;
    sizes: string[];
    material: string | null;
    description: string | null;
    images: string[];
    colors: string[];
    /** Foto per pilihan di `colors`; pilihan tanpa foto tidak ada di sini. */
    colorImages: VariantImages;
    offering: PublicOffering | null;
    offerings: PublicOffering[];
  }>;
};

export function getPublicProduct(sellerSlug: string, productSlug: string) {
  return api.get<PublicProduct>(`/public/store/${encodeURIComponent(sellerSlug)}/products/${encodeURIComponent(productSlug)}`);
}
