import { AuthShell } from "@/app/account/AuthShell";
import { SellerAuthForm } from "../SellerAuthForm";

export default async function SellerResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <AuthShell audience="seller" title="Buat kata sandi baru" copy="Tautan ini berlaku 30 menit dan hanya bisa dipakai sekali.">
      <SellerAuthForm mode="reset" token={token} />
    </AuthShell>
  );
}
