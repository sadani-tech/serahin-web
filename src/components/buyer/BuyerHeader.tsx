import Link from "next/link";
import { AccountCartLink } from "@/app/account/AccountCartLink";
import { SerahinLogo } from "@/components/brand";
import { ChatLink } from "@/components/chat/ChatLink";
import { ProfileMenu } from "@/components/ProfileMenu";
import { getBuyerAvatarUrl } from "@/lib/buyer-avatar";
import { getSession } from "@/lib/session";
import { BuyerNavLinks } from "./BuyerNavLinks";

const PILL = "inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-bold transition";

/**
 * Kepala halaman untuk seluruh perjalanan belanja: katalog, toko, halaman PO,
 * keranjang, akun, dan portal. Pengunjung yang belum masuk mendapat tombol Masuk.
 */
export async function BuyerHeader() {
  const user = await getSession();
  const isBuyer = user?.role === "BUYER";
  const avatarUrl = isBuyer ? await getBuyerAvatarUrl(user) : null;
  return (
    <header className="relative z-30 border-b border-sand-200 bg-white lg:sticky lg:top-0">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <SerahinLogo href="/" size="sm" />
        <BuyerNavLinks buyer={isBuyer} />
        <div className="ml-auto flex items-center gap-2">
          {isBuyer && <ChatLink />}
          {user?.role !== "SELLER" && user?.role !== "ADMIN" && <AccountCartLink />}
          {isBuyer ? (
            <ProfileMenu user={{ name: user.name, email: user.email, role: "BUYER", avatarUrl }} />
          ) : user ? (
            <Link href={user.role === "SELLER" ? "/seller/dashboard" : "/dashboard"} className={`${PILL} bg-brand-600 text-white hover:bg-brand-700`}>Buka dashboard</Link>
          ) : (
            <Link href="/account/login" className={`${PILL} bg-brand-600 text-white hover:bg-brand-700`}>Masuk</Link>
          )}
        </div>
      </div>
    </header>
  );
}
