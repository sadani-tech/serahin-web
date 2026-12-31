"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export type SaveBankAccountState = { error?: string; success?: string; warning?: string } | undefined;

export async function saveBankAccount(_prev: SaveBankAccountState, formData: FormData): Promise<SaveBankAccountState> {
  const id = String(formData.get("id") ?? "").trim();
  const body = {
    accountType: String(formData.get("accountType") ?? "BANK"),
    bankName: String(formData.get("bankName") ?? ""),
    accountNumber: String(formData.get("accountNumber") ?? ""),
    accountHolderName: String(formData.get("accountHolderName") ?? ""),
    isPrimary: formData.get("isPrimary") === "1",
    // isActive hanya relevan untuk rekening yang sudah ada (form tambah
    // rekening baru selalu aktif secara default) — v2.3.7 FR-37.35/37.36.
    ...(id ? { isActive: formData.get("isActive") === "1" } : {}),
  };
  let accountId = id;
  try {
    if (id) await api.patch(`/seller/bank-accounts/${id}`, body);
    else accountId = (await api.post<{ id: string }>("/seller/bank-accounts", body)).id;
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Rekening belum dapat disimpan." };
  }

  const qr = formData.get("qr");
  try {
    if (qr instanceof File && qr.size > 0) {
      const upload = new FormData();
      upload.set("file", qr);
      await api.postForm(`/seller/bank-accounts/${accountId}/qr`, upload);
    } else if (formData.get("removeQr") === "1") {
      await api.del(`/seller/bank-accounts/${accountId}/qr`);
    }
  } catch (error) {
    revalidatePath("/rekening");
    return { warning: `Rekening tersimpan, tetapi foto QRIS belum berubah. ${error instanceof ApiError ? error.message : "Tekan Ubah untuk mencoba lagi."}` };
  }
  revalidatePath("/rekening");
  return { success: "Rekening tersimpan." };
}

export async function deleteBankAccount(id: string) {
  let error: unknown;
  try {
    await api.del(`/seller/bank-accounts/${id}`);
    revalidatePath("/rekening");
  } catch (reason) {
    error = reason;
  }
  redirect(error
    ? `/rekening?error=${encodeURIComponent(error instanceof ApiError ? error.message : "Rekening belum dapat dihapus")}`
    : "/rekening?success=Rekening berhasil dihapus");
}
