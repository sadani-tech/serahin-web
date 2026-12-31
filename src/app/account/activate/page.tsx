import { AuthForm } from "../AuthForm";
import { AuthShell } from "../AuthShell";
import { activateBuyerAction } from "@/lib/buyer-auth-actions";

export default async function ActivatePage({ searchParams }: { searchParams: Promise<{ token?: string; callbackUrl?: string }> }) {
  const { token = "", callbackUrl = "/account" } = await searchParams;
  return <AuthShell title="Aktifkan akun" copy="Tekan tombol di bawah untuk mulai memakai akun Anda.">
    {token ? <AuthForm action={activateBuyerAction} hidden={{ token, callbackUrl }} fields={[]} submit="Aktifkan akun" /> : <p className="text-sm font-semibold leading-6 text-rose-700">Tautan ini tidak lengkap. Buka lagi dari email yang Anda terima.</p>}
  </AuthShell>;
}
