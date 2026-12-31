import { AuthForm } from "@/app/account/AuthForm";
import { AuthShell } from "@/app/account/AuthShell";
import { loginAction } from "@/lib/auth-actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/dashboard";

  return (
    <AuthShell audience="admin" title="Masuk ke panel Admin" copy="Khusus tim internal Serahin.">
      <AuthForm
        action={loginAction}
        hidden={{ callbackUrl }}
        submit="Masuk"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Kata sandi", type: "password", autoComplete: "current-password" },
        ]}
        footer={{ text: "Bukan tim Serahin?", href: "/seller/login", label: "Masuk sebagai Seller" }}
      />
    </AuthShell>
  );
}
