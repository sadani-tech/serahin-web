"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";

export type ActionResult = { error?: string };

async function run(request: Promise<unknown>, fallback: string): Promise<ActionResult> {
  try {
    await request;
    return {};
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : fallback };
  } finally {
    // Status reseller juga tampil di daftar Pembeli dan dashboard.
    revalidatePath("/reseller");
    revalidatePath("/pembeli");
    revalidatePath("/seller/dashboard");
  }
}

const path = (id: string, action: string) => `/seller/resellers/${encodeURIComponent(id)}/${action}`;

export async function appointReseller(target: { email: string } | { buyerUserId: string }): Promise<ActionResult> {
  return run(api.post("/seller/resellers", target), "Reseller belum ditambahkan. Coba lagi.");
}

export async function approveReseller(id: string): Promise<ActionResult> {
  return run(api.post(path(id, "approve")), "Pengajuan belum disetujui. Coba lagi.");
}

export async function rejectReseller(id: string, reason: string): Promise<ActionResult> {
  return run(api.post(path(id, "reject"), { reason: reason || undefined }), "Pengajuan belum ditolak. Coba lagi.");
}

export async function endReseller(id: string, reason: string): Promise<ActionResult> {
  return run(api.post(path(id, "end"), { reason: reason || undefined }), "Status reseller belum diakhiri. Coba lagi.");
}

export async function setAcceptsResellers(acceptsResellers: boolean): Promise<ActionResult> {
  return run(api.patch("/seller/resellers/settings", { acceptsResellers }), "Pengaturan belum tersimpan. Coba lagi.");
}

export async function saveResellerPrices(salesEventId: string, items: { productId: string; price: number | null }[]): Promise<ActionResult> {
  return run(api.patch(`/seller/resellers/prices/${encodeURIComponent(salesEventId)}`, { items }), "Harga belum tersimpan. Coba lagi.");
}
