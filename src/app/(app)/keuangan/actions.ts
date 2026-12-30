"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";

export type AdjustmentState = { error?: string; savedAt?: number } | undefined;

export async function createAdjustment(_prev: AdjustmentState, formData: FormData): Promise<AdjustmentState> {
  const jumlah = Number(formData.get("jumlah") || 0);
  if (!(jumlah > 0)) return { error: "Jumlah harus lebih dari 0." };
  try {
    await api.post("/keuangan/penyesuaian", {
      campaignId: String(formData.get("campaignId") ?? ""),
      kategori: String(formData.get("kategori") ?? ""),
      jumlah,
      tanggal: String(formData.get("tanggal") ?? ""),
      alasan: String(formData.get("alasan") ?? "").trim(),
    });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Gagal menyimpan catatan." };
  }
  revalidatePath("/keuangan");
  return { savedAt: Date.now() };
}

export async function deleteAdjustment(id: string): Promise<{ error?: string }> {
  try {
    await api.del(`/keuangan/penyesuaian/${id}`);
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Gagal menghapus catatan." };
  }
  revalidatePath("/keuangan");
  return {};
}
