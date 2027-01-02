"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "@/components/CartProvider";
import { useChat } from "@/components/chat/ChatProvider";
import type { UserRole } from "@/lib/types";
import { listenForInstallPrompt } from "./install-prompt";

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** Halaman dengan alur atau bilah aksi sendiri di tepi bawah layar. */
function hasOwnFlow(pathname: string) {
  return (
    /^\/store\/[^/]+\/produk\//.test(pathname) ||
    under(pathname, "/po") ||
    under(pathname, "/payment") ||
    under(pathname, "/seller") ||
    pathname.startsWith("/account/chat/") ||
    pathname === "/login"
  );
}

function isShopping(pathname: string) {
  return ["/catalog", "/katalog", "/store", "/arsip"].some((base) => under(pathname, base));
}

/** Navigasi bawah Buyer di HP/tablet. Pengunjung tanpa akun melihatnya di
 * halaman belanja saja; halaman portal bertoken tetap bersih untuk mereka. */
export function BuyerBottomNav({ role }: { role?: UserRole }) {
  const pathname = usePathname();
  const { count } = useCart();
  const { unread } = useChat();

  useEffect(listenForInstallPrompt, []);

  if (role && role !== "BUYER") return null;
  const isBuyer = role === "BUYER";
  if (hasOwnFlow(pathname)) return null;
  if (!isBuyer && !isShopping(pathname) && pathname !== "/cart") return null;

  // Halaman reseller dibuka dari menu Akun.
  const onProfile = under(pathname, "/account/profile") || under(pathname, "/account/reseller");
  const onChat = under(pathname, "/account/chat");
  const items = [
    { href: "/catalog", label: "Belanja", active: isShopping(pathname), icon: <path d="M4 9h16l-1 11H5L4 9Zm4 0V7a4 4 0 0 1 8 0v2" /> },
    { href: "/cart", label: "Keranjang", active: pathname === "/cart", badge: count, unit: "item", icon: <><path d="M3 4h2l2.4 11h10.2L20 7H6" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="16" cy="19.5" r="1.3" /></> },
    { href: "/account", label: "Pesanan", active: isBuyer && (under(pathname, "/portal") || (under(pathname, "/account") && !onProfile && !onChat)), icon: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9.5 8h5M9.5 12h5" /></> },
    ...(isBuyer ? [{ href: "/account/chat", label: "Chat", active: onChat, badge: unread, unit: "pesan belum dibaca", icon: <path d="M4 5.5h16v11H9.5L5 20v-3.5H4z" /> }] : []),
    isBuyer
      ? { href: "/account/profile", label: "Akun", active: onProfile, icon: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></> }
      : { href: "/account/login", label: "Masuk", active: false, icon: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></> },
  ];

  return (
    <nav className="buyer-nav" aria-label="Navigasi Buyer">
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          aria-label={item.badge ? `${item.label}, ${item.badge} ${item.unit}` : undefined}
          className="buyer-nav__item nav-spin"
        >
          <span className="buyer-nav__icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">{item.icon}</svg>
            {item.badge ? <span className="buyer-nav__badge" aria-hidden="true">{item.badge > 99 ? "99+" : item.badge}</span> : null}
          </span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
