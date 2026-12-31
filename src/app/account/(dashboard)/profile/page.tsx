import Link from "next/link";
import { api } from "@/lib/api";
import { InstallAppCard } from "@/components/mobile/InstallAppCard";
import { logoutAction } from "@/lib/auth-actions";
import { PageHeader, PageIcon } from "@/components/page";
import { AvatarForm, ProfileForms } from "./ProfileForms";

const ACCOUNT_LINKS = [
  { href: "/account/checkout-groups", label: "Checkout gabungan" },
  { href: "/account/reseller", label: "Reseller" },
  { href: "/contact", label: "Bantuan dan kontak" },
  { href: "/refund-policy", label: "Kebijakan pengembalian dana" },
];

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [profile, { callbackUrl }] = await Promise.all([
    api.get<{ name: string; email: string | null; phone: string | null; hasPassword: boolean; avatarUrl: string | null }>("/auth/buyer/profile"),
    searchParams,
  ]);
  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Akun saya" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start">
      <AvatarForm name={profile.name} email={profile.email} avatarUrl={profile.avatarUrl} />
      <div className="min-w-0 space-y-5 lg:row-span-2"><ProfileForms profile={profile} callbackUrl={callbackUrl} /></div>
      <div className="space-y-5">
      <InstallAppCard />
      <nav aria-label="Menu akun" className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm">
        {ACCOUNT_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="flex min-h-13 items-center justify-between gap-3 border-b border-sand-100 px-4 text-sm font-bold text-sand-800 hover:bg-sand-50 sm:px-5">
            {item.label}<PageIcon name="arrow" className="h-4 w-4 text-sand-400" />
          </Link>
        ))}
        <form action={logoutAction}><button type="submit" className="flex min-h-13 w-full items-center px-4 text-sm font-bold text-rose-700 hover:bg-rose-50 sm:px-5">Keluar</button></form>
      </nav>
      </div>
      </div>
    </main>
  );
}
