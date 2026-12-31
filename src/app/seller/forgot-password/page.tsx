import Link from "next/link";
import { AuthShell } from "@/app/account/AuthShell";
import { SellerAuthForm } from "../SellerAuthForm";

export default function SellerForgotPasswordPage() {
  return (
    <AuthShell audience="seller" title="Lupa kata sandi" copy="Tulis email akun Seller Anda. Jika terdaftar, kami kirim tautan untuk membuat kata sandi baru.">
      <SellerAuthForm mode="forgot" />
      <p className="mt-6 border-t border-sand-100 pt-5 text-center text-sm"><Link href="/seller/login" className="font-bold text-brand-700 hover:underline">Kembali ke halaman masuk</Link></p>
    </AuthShell>
  );
}
