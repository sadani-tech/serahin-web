import { AuthShell } from "@/app/account/AuthShell";
import { SellerAuthForm } from "../SellerAuthForm";

export default async function SellerActivatePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell audience="seller" title="Buat kata sandi akun Seller" copy="Tautan aktivasi hanya bisa dipakai sekali.">
      <SellerAuthForm mode="activate" token={token} />
    </AuthShell>
  );
}
