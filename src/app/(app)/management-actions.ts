"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { attempt, returnPath, type ActionResult } from "@/lib/action-result";

function payload(formData: FormData) {
  return { reason: String(formData.get("reason") ?? ""), confirmation: String(formData.get("confirmation") ?? "") };
}

export async function archiveBuyer(id: string, formData: FormData): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/admin/buyers/${id}/archive`, payload(formData)), "Data pembeli gagal dihapus.");
  if (result.error) return result;
  revalidatePath("/pembeli");
  redirect(returnPath(formData, "/pembeli"));
}

export async function archiveSeller(id: string, formData: FormData): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/admin/sellers/${id}/archive`, payload(formData)), "Data toko gagal dihapus.");
  if (result.error) return result;
  revalidatePath("/penjual");
  redirect(returnPath(formData, "/penjual"));
}

export async function setSellerPaymentGateway(id: string, enabled: boolean) {
  await api.patch(`/admin/sellers/${id}/payment-gateway`, { enabled });
  revalidatePath(`/penjual/${id}`);
}

function refreshSeller(id: string) {
  revalidatePath("/penjual");
  revalidatePath(`/penjual/${id}`);
  revalidatePath("/dashboard");
}

export type SellerApprovalState = { error?: string } | undefined;

export async function approveSeller(id: string, _prev: SellerApprovalState, formData: FormData): Promise<SellerApprovalState> {
  try {
    await api.post(`/sellers/${id}/approve`, {
      identityChecked: formData.get("identityChecked") === "on",
      businessChecked: formData.get("businessChecked") === "on",
      whatsappChecked: formData.get("whatsappChecked") === "on",
      note: String(formData.get("note") ?? "").trim() || undefined,
    });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Gagal menyetujui Seller." };
  }
  refreshSeller(id);
  return undefined;
}

/** Tautan KTP hanya berlaku sebentar; Backend mencatat setiap pembukaan. */
export async function openSellerIdentity(id: string): Promise<{ url?: string; error?: string }> {
  try {
    const { url } = await api.post<{ url: string }>(`/sellers/${id}/identity-document/view`);
    return { url };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "KTP tidak dapat dibuka." };
  }
}

export async function resendSellerActivation(id: string): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/sellers/${id}/activation`), "Email aktivasi gagal dikirim.");
  refreshSeller(id);
  return result;
}

export async function rejectSeller(id: string, formData: FormData): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/sellers/${id}/reject`, { reason: String(formData.get("reason") ?? "") }), "Pengajuan gagal ditolak.");
  refreshSeller(id);
  return result;
}

export async function suspendSeller(id: string, formData: FormData): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/sellers/${id}/suspend`, { reason: String(formData.get("reason") ?? "") }), "Toko gagal ditangguhkan.");
  refreshSeller(id);
  return result;
}

export async function reactivateSeller(id: string): Promise<ActionResult> {
  const result = await attempt(() => api.post(`/sellers/${id}/reactivate`), "Toko gagal diaktifkan.");
  refreshSeller(id);
  return result;
}

export async function decideSellerPhoneChange(id: string, decision: "approve" | "reject", reason?: string): Promise<{ error?: string }> {
  try {
    await api.post(`/sellers/phone-change-requests/${id}/${decision}`, decision === "reject" ? { reason } : {});
    revalidatePath("/penjual");
    return {};
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Gagal memproses permintaan nomor." };
  }
}

// v2.3.9 FR-42.7: hapus pesanan satu klik (ikon tong sampah + modal
// yakin/tidak) — tidak perlu lagi alasan tertulis/konfirmasi ketik ulang.
export async function removeOrder(campaignId: string, orderId: string): Promise<{ error?: string }> {
  try {
    await api.post(`/admin/preorders/${campaignId}/orders/${orderId}/remove`, {});
    revalidatePath(`/pre-orders/${campaignId}`);
    return {};
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "Gagal menghapus pesanan." };
  }
}
