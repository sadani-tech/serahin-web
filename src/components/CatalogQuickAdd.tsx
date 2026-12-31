"use client";
import Link from "next/link";
import { CartIcon } from "@/components/brand";
import { useCart } from "@/components/CartProvider";
import { pickPricing, type PricingFields } from "@/lib/quantity-promo";

const BUTTON = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun-200 text-sand-900 transition hover:bg-sun-300 disabled:cursor-not-allowed disabled:opacity-40";

/** Tombol keranjang di kartu katalog. Produk dengan pilihan varian atau ukuran dibuka dulu detailnya. */
export function CatalogQuickAdd({ detailHref, event, item, role }: {
  detailHref: string;
  event: { salesEventId: string; eventTitle: string; formToken: string; sellerId?: string | null; sellerName: string; endsAt: string };
  item: PricingFields & { variantId: string; name: string; price: number; image?: string | null; colors?: string[]; sizes?: string[]; quotaRemaining: number };
  role?: string;
}) {
  const { addItem } = useCart();
  if (role === "SELLER") return null;
  if (item.colors?.length || item.sizes?.length) {
    return <Link href={detailHref} className={BUTTON} aria-label={`Pilih opsi ${item.name}`} title="Pilih opsi"><CartIcon className="h-5 w-5" /></Link>;
  }
  return (
    <button
      type="button"
      onClick={async () => { await addItem(event, { variantId: item.variantId, name: item.name, price: item.price, ...pickPricing(item), quantity: 1, image: item.image, colors: item.colors }); }}
      disabled={item.quotaRemaining <= 0}
      className={BUTTON}
      aria-label={item.quotaRemaining > 0 ? `Tambah ${item.name} ke keranjang` : `${item.name}, kuota habis`}
      title={item.quotaRemaining > 0 ? "Tambah ke keranjang" : "Kuota habis"}
    >
      <CartIcon className="h-5 w-5" />
    </button>
  );
}
