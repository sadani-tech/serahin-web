import Link from "next/link";
import { AuthShell } from "@/app/account/AuthShell";
import { SellerAuthForm } from "../SellerAuthForm";

export default function SellerLoginPage() {
  return (
    <AuthShell audience="seller" legal title="Masuk sebagai Seller" copy="Untuk mengelola Batch PO, pesanan, dan pembayaran toko Anda.">
      <SellerAuthForm mode="login" />
      <p className="mt-6 border-t border-sand-100 pt-5 text-center text-sm text-sand-600">Belum menjadi Seller? <Link href="/seller" className="font-bold text-brand-700 hover:underline">Ajukan toko Anda</Link></p>
    </AuthShell>
  );
}
