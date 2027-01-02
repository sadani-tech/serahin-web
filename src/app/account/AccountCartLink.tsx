"use client";

import { CartIcon } from "@/components/brand";
import { useCart } from "@/components/CartProvider";
import { HeaderIconLink } from "@/components/HeaderIconLink";

export function AccountCartLink() {
  const { count } = useCart();
  return <HeaderIconLink href="/cart" label="Keranjang" count={count} unit="item"><CartIcon className="h-5 w-5" /></HeaderIconLink>;
}
