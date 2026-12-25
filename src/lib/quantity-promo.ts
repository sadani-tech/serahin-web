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

/** Ambil hanya data promo, misalnya saat menyalin varian ke keranjang. */
export function pickPromo(source: PromoFields): PromoFields {
  return { promoMinQuantity: source.promoMinQuantity, promoRules: source.promoRules, promoDiscountPerUnit: source.promoDiscountPerUnit };
}

/**
 * Harga per unit setelah promo. Harus sama dengan `common/quantity-promo.ts`
 * di backend: semua aturan wajib terpenuhi, dan MIN_UNIT_PRICE menentukan
 * produk mana yang dihitung sekaligus mendapat potongan.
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
  const priceOf = (price: number) => applies && price >= minUnitPrice ? Math.max(0, price - discount) : price;
  return { applies, priceOf };
}

/**
 * Total potongan pada harga pesanan tersimpan (0 bila tidak ada atau harganya
 * kustom). Tidak menilai ulang syarat, karena aturan promo bisa berubah setelah
 * pesanan dibuat. Sama dengan `appliedOrderPromotion` di backend.
 */
export function savedPromoDiscount(
  promo: PromoFields | null | undefined,
  items: Array<{ unitPrice: number; catalogPrice: number; quantity: number }>,
): number {
  const discount = Number(promo?.promoDiscountPerUnit ?? 0);
  if (items.some((item) => ![item.catalogPrice, Math.max(0, item.catalogPrice - discount)].includes(item.unitPrice))) return 0;
  return items.reduce((sum, item) => sum + (item.catalogPrice - item.unitPrice) * item.quantity, 0);
}

export function cartTotal(items: Array<PromoFields & { price: number; quantity: number }>): number {
  return items.reduce((sum, item) => sum + promoPricer(item, items).priceOf(item.price) * item.quantity, 0);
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
