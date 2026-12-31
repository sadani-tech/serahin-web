import type { Metadata } from "next";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { getSession } from "@/lib/session";
import { CartPageClient } from "./CartPageClient";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Keranjang", robots: { index: false, follow: false } };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const session = await getSession();
  const { checkout } = await searchParams;
  const buyerProfile = session?.role === "BUYER"
    ? await api.get<{ name: string; email: string | null; phone: string | null; avatarUrl: string | null }>("/auth/buyer/profile").catch(() => ({ name: session.name, email: session.email, phone: null, avatarUrl: null }))
    : null;
  return (
    <>
      <BuyerHeader />
      <div className="dashboard-main flex-1 bg-cream-soft">
        <CartPageClient resumeCheckout={checkout === "1"} switchingAccount={Boolean(session && session.role !== "BUYER")} buyerProfile={buyerProfile} />
      </div>
      <PublicFooter />
    </>
  );
}
