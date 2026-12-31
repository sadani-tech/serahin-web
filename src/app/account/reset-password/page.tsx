import { AuthForm } from "../AuthForm";
import { AuthShell } from "../AuthShell";
import { resetPasswordAction } from "@/lib/buyer-auth-actions";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <AuthShell title="Buat kata sandi baru" copy="Tautan ini hanya bisa dipakai sekali.">
    {token ? <AuthForm action={resetPasswordAction} hidden={{ token }} submit="Simpan kata sandi" fields={[
      { name: "password", label: "Kata sandi baru", hint: "Minimal 8 karakter.", type: "password", autoComplete: "new-password", minLength: 8 },
      { name: "confirmPassword", label: "Ulangi kata sandi", type: "password", autoComplete: "new-password", minLength: 8 },
    ]} footer={{ href: "/account/login", label: "Kembali ke halaman masuk" }} /> : <p className="text-sm font-semibold leading-6 text-rose-700">Tautan ini tidak lengkap. Buka lagi dari email yang Anda terima.</p>}
  </AuthShell>;
}
