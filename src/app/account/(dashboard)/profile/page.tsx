import Link from "next/link";
import { api } from "@/lib/api";
import { InstallAppCard } from "@/components/mobile/InstallAppCard";
import { logoutAction } from "@/lib/auth-actions";
import { ProfileForms } from "./ProfileForms";

const ACCOUNT_LINKS = [
  { href: "/account/checkout-groups", label: "Checkout gabungan" },
  { href: "/contact", label: "Bantuan & kontak" },
  { href: "/refund-policy", label: "Kebijakan refund" },
];

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [profile, { callbackUrl }] = await Promise.all([
    api.get<{ name: string; email: string | null; phone: string | null; hasPassword: boolean; avatarUrl: string | null }>("/auth/buyer/profile"),
    searchParams,
  ]);
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-10 sm:px-6 sm:py-8">
    <Link href="/account" className="hidden min-h-10 items-center text-sm font-bold text-brand-700 lg:inline-flex">← Kembali ke pesanan</Link>
    <header className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-brand-100">Akun Buyer</p><h1 className="mt-1 text-2xl font-extrabold sm:mt-2 sm:text-3xl">Profil saya</h1><p className="mt-2 hidden max-w-xl text-sm leading-6 text-brand-50 sm:block">Atur identitas, kontak WhatsApp, dan keamanan akun untuk memudahkan transaksi berikutnya.</p><p className="mt-3 inline-block sm:mt-5 max-w-full break-all rounded-full bg-white/15 px-4 py-2 text-sm font-bold">{profile.email || profile.name}</p></header>
    <ProfileForms profile={profile} callbackUrl={callbackUrl}/>
    <InstallAppCard />
    <nav aria-label="Menu akun" className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm lg:hidden">
      {ACCOUNT_LINKS.map((item) => <Link key={item.href} href={item.href} className="flex min-h-13 items-center justify-between border-b border-sand-100 px-5 text-sm font-bold text-sand-800">{item.label}<span aria-hidden="true" className="text-sand-400">›</span></Link>)}
      <form action={logoutAction}><button type="submit" className="flex min-h-13 w-full items-center px-5 text-sm font-extrabold text-rose-700">Keluar</button></form>
    </nav>
  </main>;
}
