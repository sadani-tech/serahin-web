"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PUBLIC_API_URL, TOKEN_COOKIE } from "@/lib/api";

export type SellerFormState = { error?: string; success?: string } | undefined;

async function message(res: Response) {
  const body = await res.json().catch(() => null) as { message?: string | string[] } | null;
  return Array.isArray(body?.message) ? body.message.join(", ") : body?.message ?? `HTTP ${res.status}`;
}

export async function applySellerAction(_state: SellerFormState, form: FormData): Promise<SellerFormState> {
  const ktp = form.get("ktp");
  if (!(ktp instanceof File) || ktp.size === 0) return { error: "Foto atau scan KTP wajib diunggah." };
  const body = new FormData();
  for (const field of ["businessName", "contactEmail", "contactPhone", "description", "logoUrl"]) {
    const value = String(form.get(field) ?? "").trim();
    if (value) body.append(field, value);
  }
  body.append("ktp", ktp);
  const res = await fetch(`${PUBLIC_API_URL}/sellers/applications`, { method: "POST", cache: "no-store", body });
  if (!res.ok) return { error: await message(res) };
  return { success: "Pengajuan diterima. Tim Serahin akan meninjau data bisnis Anda." };
}

export async function sellerLoginAction(_state: SellerFormState, form: FormData): Promise<SellerFormState> {
  const res = await fetch(`${PUBLIC_API_URL}/auth/seller/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") }),
  });
  if (!res.ok) return { error: await message(res) };
  const data = await res.json() as { accessToken: string; maxAgeSeconds?: number };
  (await cookies()).set(TOKEN_COOKIE, data.accessToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: data.maxAgeSeconds ?? 60 * 60 * 24 * 30 });
  redirect("/seller/dashboard");
}

export async function activateSellerAction(_state: SellerFormState, form: FormData): Promise<SellerFormState> {
  const res = await fetch(`${PUBLIC_API_URL}/auth/seller/activate`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ token: String(form.get("token") ?? ""), password: String(form.get("password") ?? ""), confirmPassword: String(form.get("confirmPassword") ?? "") }),
  });
  if (!res.ok) return { error: await message(res) };
  const data = await res.json() as { accessToken: string; maxAgeSeconds?: number };
  (await cookies()).set(TOKEN_COOKIE, data.accessToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: data.maxAgeSeconds ?? 60 * 60 * 24 * 30 });
  redirect("/seller/dashboard");
}

export async function forgotPasswordSellerAction(_state: SellerFormState, form: FormData): Promise<SellerFormState> {
  const res = await fetch(`${PUBLIC_API_URL}/auth/seller/forgot-password`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ email: String(form.get("email") ?? "") }),
  });
  if (!res.ok) return { error: await message(res) };
  const data = await res.json() as { message?: string };
  return { success: data.message ?? "Jika email terdaftar, tautan reset akan dikirim." };
}

export async function resetPasswordSellerAction(_state: SellerFormState, form: FormData): Promise<SellerFormState> {
  const res = await fetch(`${PUBLIC_API_URL}/auth/seller/reset-password`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ token: String(form.get("token") ?? ""), password: String(form.get("password") ?? ""), confirmPassword: String(form.get("confirmPassword") ?? "") }),
  });
  if (!res.ok) return { error: await message(res) };
  const data = await res.json() as { accessToken: string; maxAgeSeconds?: number };
  (await cookies()).set(TOKEN_COOKIE, data.accessToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: data.maxAgeSeconds ?? 60 * 60 * 24 * 30 });
  redirect("/seller/dashboard");
}
