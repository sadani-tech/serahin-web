import { AuthForm } from "../AuthForm";
import Link from "next/link";
import { AuthShell } from "../AuthShell";
import { buyerRegisterAction } from "@/lib/buyer-auth-actions";
import { GoogleBuyerSignIn } from "@/components/GoogleBuyerSignIn";

const LINK = "font-bold text-brand-700 underline underline-offset-2";

export default async function BuyerRegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl = "/account" } = await searchParams;
  return <AuthShell title="Daftar akun Buyer" copy="Barang di keranjang Anda tetap tersimpan.">
    <AuthForm action={buyerRegisterAction} hidden={{ callbackUrl }} submit="Daftar" fields={[
      { name: "name", label: "Nama lengkap", autoComplete: "name" },
      { name: "email", label: "Email", type: "email", autoComplete: "email" },
      { name: "phone", label: "Nomor WhatsApp", hint: "Dipakai Seller untuk mengabari pesanan Anda.", type: "tel", autoComplete: "tel" },
      { name: "password", label: "Kata sandi", hint: "Minimal 8 karakter.", type: "password", autoComplete: "new-password", minLength: 8 },
      { name: "confirmPassword", label: "Ulangi kata sandi", type: "password", autoComplete: "new-password", minLength: 8 },
      { name: "acceptPolicies", label: <>Saya menyetujui <Link href="/terms" target="_blank" className={LINK}>Syarat &amp; Ketentuan</Link>, <Link href="/privacy" target="_blank" className={LINK}>Kebijakan Privasi</Link>, dan <Link href="/refund-policy" target="_blank" className={LINK}>Kebijakan Refund</Link>.</>, type: "checkbox", required: true },
    ]} footer={{ href: `/account/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, text: "Sudah punya akun?", label: "Masuk" }} success={{ title: "Buka email Anda", copy: "Kami mengirim tautan aktivasi. Tekan Aktifkan akun di email itu, lalu Anda bisa masuk." }} social={<GoogleBuyerSignIn callbackUrl={callbackUrl} />} />
  </AuthShell>;
}
