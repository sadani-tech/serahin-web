"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SHOP = { href: "/catalog", label: "Belanja", active: (path: string) => /^\/(catalog|po)(\/|$)|^\/store\/./.test(path) };
const STORES = { href: "/store", label: "Toko", active: (path: string) => path === "/store" };
const BUYER_LINKS = [
  SHOP,
  STORES,
  { href: "/account", label: "Pesanan", active: (path: string) => path === "/account" || path.startsWith("/account/orders") || path.startsWith("/portal") },
  { href: "/account/checkout-groups", label: "Checkout gabungan", active: (path: string) => path.startsWith("/account/checkout-groups") },
  { href: "/account/reseller", label: "Reseller", active: (path: string) => path.startsWith("/account/reseller") },
];
const GUEST_LINKS = [SHOP, STORES, { href: "/contact", label: "Bantuan", active: () => false }];

/** Navigasi belanja di layar lebar. Di HP digantikan bilah navigasi bawah. */
export function BuyerNavLinks({ buyer }: { buyer: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi belanja" className="ml-4 hidden items-center gap-1 lg:flex">
      {(buyer ? BUYER_LINKS : GUEST_LINKS).map((link) => {
        const active = link.active(pathname);
        return (
          <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-bold transition ${active ? "bg-brand-50 text-brand-800" : "text-sand-600 hover:bg-sand-50 hover:text-sand-900"}`}>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
