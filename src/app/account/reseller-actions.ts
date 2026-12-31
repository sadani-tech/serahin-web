"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";

type Result = { error?: string };

async function run(request: Promise<unknown>, storeSlug: string, fallback: string): Promise<Result> {
  try {
    await request;
    return {};
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : fallback };
  } finally {
    revalidatePath(`/store/${storeSlug}`);
    revalidatePath("/account/reseller");
  }
}

export async function applyReseller(storeSlug: string, message: string): Promise<Result> {
  return run(api.post("/buyer/resellers", { sellerSlug: storeSlug, message: message.trim() || undefined }), storeSlug, "Pengajuan belum terkirim. Coba lagi.");
}

/** Membatalkan pengajuan atau berhenti menjadi reseller. */
export async function leaveReseller(id: string, storeSlug: string): Promise<Result> {
  return run(api.del(`/buyer/resellers/${encodeURIComponent(id)}`), storeSlug, "Perubahan belum tersimpan. Coba lagi.");
}
