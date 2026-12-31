import { AuthForm } from "../AuthForm";
import { AuthShell } from "../AuthShell";
import { forgotPasswordAction } from "@/lib/buyer-auth-actions";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email = "" } = await searchParams;
  return <AuthShell title="Lupa kata sandi" copy="Tulis email akun Anda. Jika terdaftar, kami kirim tautan untuk membuat kata sandi baru."><AuthForm action={forgotPasswordAction} submit="Kirim tautan" fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email", defaultValue: email }]} footer={{ href: "/account/login", label: "Kembali ke halaman masuk" }} /></AuthShell>;
}
