import { formatRupiah } from "@/lib/format";

export const PROMO_RULE_TYPES = ["MIN_QUANTITY", "MIN_SUBTOTAL", "MIN_UNIT_PRICE"] as const;
export type PromoRuleType = (typeof PROMO_RULE_TYPES)[number];
export type PromoRule = { type: PromoRuleType; value: number };

export type PromoFields = {
  /** Hanya untuk data lama (keranjang tersimpan, API sebelum promoRules). */
  promoMinQuantity?: number | null;
  promoRules?: PromoRule[] | null;
  promoDiscountPerUnit?: number | string | null;
};

export function promoRules(promo: PromoFields | null | undefined): PromoRule[] {
  if (promo?.promoRules?.length) return promo.promoRules;
  return promo?.promoMinQuantity != null ? [{ type: "MIN_QUANTITY", value: promo.promoMinQuantity }] : [];
}

/** Data penentu harga selain harga normal: promo Batch PO dan harga reseller (hanya terisi untuk reseller aktif). */
export type PricingFields = PromoFields & { resellerPrice?: number | null };

/** Ambil hanya data penentu harga, misalnya saat menyalin varian ke keranjang. */
export function pickPricing({ hargaReseller, ...source }: PricingFields & { hargaReseller?: number | null }): PricingFields {
  return {
    promoMinQuantity: source.promoMinQuantity,
    promoRules: source.promoRules,
    promoDiscountPerUnit: source.promoDiscountPerUnit,
    resellerPrice: source.resellerPrice ?? hargaReseller ?? null,
  };
}

/**
 * Harga per unit setelah promo. Harus sama dengan `common/quantity-promo.ts`
 * di backend: semua aturan wajib terpenuhi, dan MIN_UNIT_PRICE menentukan
 * produk mana yang dihitung sekaligus mendapat potongan. Harga reseller tidak
 * digabung dengan promo: tiap barang memakai yang paling murah.
 */
export function promoPricer(promo: PromoFields | null | undefined, lines: Array<{ price: number; quantity: number }>) {
  const rules = promoRules(promo);
  const discount = Number(promo?.promoDiscountPerUnit ?? 0);
  const minUnitPrice = Math.max(0, ...rules.filter((rule) => rule.type === "MIN_UNIT_PRICE").map((rule) => rule.value));
  const eligible = lines.filter((line) => line.price >= minUnitPrice);
  const quantity = eligible.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = eligible.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const applies = rules.length > 0 && quantity > 0 && rules.every((rule) => {
    switch (rule.type) {
      case "MIN_QUANTITY": return quantity >= rule.value;
      case "MIN_SUBTOTAL": return subtotal >= rule.value;
      case "MIN_UNIT_PRICE": return true;
      default: return false;
    }
  });
  const priceOf = (price: number, resellerPrice?: number | null) =>
    Math.min(applies && price >= minUnitPrice ? Math.max(0, price - discount) : price, resellerPrice ?? price);
  return { applies, priceOf };
}

export function cartTotal(items: Array<PricingFields & { price: number; quantity: number }>): number {
  return items.reduce((sum, item) => sum + promoPricer(item, items).priceOf(item.price, item.resellerPrice) * item.quantity, 0);
}

/** Nama yang disimpan backend di pesanan untuk harga reseller. */
const RESELLER_PRICE_NAME = "Harga reseller";

/** Nama potongan pada pesanan yang sudah dibuat. */
export function appliedDiscountName(name: string): string {
  return name === RESELLER_PRICE_NAME ? name : `Promo ${name}`;
}

/** Label baris potongan di ringkasan, sesuai asal potongannya. */
export function discountLabel(lines: Array<{ price: number; unitPrice: number; resellerPrice?: number | null }>): string {
  const reseller = lines.some((line) => line.resellerPrice != null && line.unitPrice === line.resellerPrice);
  const promo = lines.some((line) => line.unitPrice < line.price && line.unitPrice !== line.resellerPrice);
  return reseller ? (promo ? "Potongan promo dan harga reseller" : "Potongan harga reseller") : "Potongan promo";
}

export function promoRuleText(rule: PromoRule): string {
  switch (rule.type) {
    case "MIN_QUANTITY": return `minimal ${rule.value} unit`;
    case "MIN_SUBTOTAL": return `total belanja minimal ${formatRupiah(rule.value)}`;
    case "MIN_UNIT_PRICE": return `harga produk minimal ${formatRupiah(rule.value)}`;
    default: return "syarat lain";
  }
}

export function promoRulesText(promo: PromoFields | null | undefined): string {
  const parts = promoRules(promo).map(promoRuleText);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} dan ${parts.at(-1)}` : parts[0] ?? "";
}

/** Kalimat promo untuk pembeli, atau null bila tidak ada promo. */
export function promoText(promo: PromoFields | null | undefined): string | null {
  const discount = Number(promo?.promoDiscountPerUnit ?? 0);
  const rules = promoRulesText(promo);
  return rules && discount > 0 ? `${rules}, hemat ${formatRupiah(discount)} per unit` : null;
}

/** Apakah promo masih bisa lebih murah daripada harga reseller akun ini. Tanpa harga reseller, selalu ya. */
export function promoCanWin(item: PricingFields & { price: number }): boolean {
  return item.resellerPrice == null || item.price - Number(item.promoDiscountPerUnit ?? 0) < item.resellerPrice;
}

/** Versi pendek untuk kartu produk; syaratnya ditulis lengkap di halaman detail. */
export function promoShortText(promo: PromoFields | null | undefined): string | null {
  const discount = Number(promo?.promoDiscountPerUnit ?? 0);
  return discount > 0 && promoRules(promo).length ? `Bisa hemat ${formatRupiah(discount)}/unit` : null;
}
