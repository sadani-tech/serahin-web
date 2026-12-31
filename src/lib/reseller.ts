import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import type { PageMeta } from "@/components/Pagination";

export type ResellerStatus = "PENDING" | "ACTIVE" | "REJECTED" | "ENDED";
export type ResellerActor = "BUYER" | "SELLER";

/** Hubungan Buyer yang sedang masuk dengan sebuah toko. */
export type StoreReseller = {
  id: string;
  status: ResellerStatus;
  decidedBy: ResellerActor | null;
  decisionReason: string | null;
  /** Kapan boleh mengajukan lagi; null bila sekarang sudah boleh. */
  reapplyAt: string | null;
};

export type BuyerReseller = Omit<StoreReseller, "decidedBy"> & {
  requestedBy: ResellerActor;
  requestedAt: string;
  decidedAt: string | null;
  productCount: number;
  seller: { slug: string; businessName: string; logoUrl: string | null; isActive: boolean };
};

export type SellerReseller = {
  id: string;
  status: ResellerStatus;
  requestedBy: ResellerActor;
  message: string | null;
  requestedAt: string;
  decidedAt: string | null;
  decidedBy: ResellerActor | null;
  decisionReason: string | null;
  orderCount: number;
  totalPurchase: number;
  buyer: { id: string; name: string; email: string | null; phone: string | null };
};

export type SellerResellerPage = {
  data: SellerReseller[];
  meta: PageMeta & { pendingCount: number; activeCount: number; acceptsResellers: boolean };
};

export type ResellerPriceEvent = { id: string; title: string; status: string; endsAt: string; productCount: number; pricedCount: number };

export type ResellerPriceItem = { productId: string; name: string; imageUrl: string | null; price: number; costPrice: number | null; resellerPrice: number | null };

export type ResellerPriceList = { id: string; title: string; promotionName: string | null; items: ResellerPriceItem[] };

/** Email reseller aktif toko, untuk menampilkan harga yang benar di formulir pesanan. */
export async function getResellerEmails(): Promise<string[]> {
  const session = await getSession();
  return session?.role === "SELLER" ? api.get<string[]>("/seller/resellers/active-emails") : [];
}
