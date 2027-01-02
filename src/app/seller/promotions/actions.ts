"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { attempt, type ActionResult } from "@/lib/action-result";

export type PromotionState = { error?: string; success?: string } | undefined;

export async function saveSellerPromotion(_previous: PromotionState, form: FormData): Promise<PromotionState> {
  const id = String(form.get("id") ?? "").trim();
  const payload = {
    name: String(form.get("name") ?? "").trim(),
    promoRules: form.getAll("promoRule").map((rule) => {
      const [type, value] = String(rule).split(":");
      return { type, value: Number(value) };
    }),
    promoDiscountPerUnit: Number(form.get("promoDiscountPerUnit")),
    isActive: form.get("isActive") === "on",
    salesEventIds: form.getAll("salesEventIds").map(String),
  };
  if (!payload.promoRules.length) return { error: "Tambahkan minimal satu aturan promo." };
  if (payload.promoRules.some((rule) => !(rule.value > 0))) return { error: "Isi nilai setiap aturan promo." };
  try {
    if (id) await api.patch(`/seller/promotions/${id}`, payload);
    else await api.post("/seller/promotions", payload);
    revalidatePath("/seller/promotions");
    revalidatePath("/catalog");
    return { success: id ? "Promo diperbarui." : "Promo dibuat." };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Promo gagal disimpan." };
  }
}

export async function deleteSellerPromotion(id: string): Promise<ActionResult> {
  const result = await attempt(() => api.del(`/seller/promotions/${id}`), "Promo gagal dihapus. Coba lagi.");
  revalidatePath("/seller/promotions");
  revalidatePath("/catalog");
  return result;
}
