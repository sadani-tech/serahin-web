import { api } from "@/lib/api";
import { PageHeader, Pill } from "@/components/page";
import { SubmitButton } from "@/components/SubmitButton";
import { Card, CardHeader, Field, Input, LinkButton, Textarea } from "@/components/ui";
import { SELLER_STATUS } from "@/lib/domain";
import { updateSellerProfile } from "./actions";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { ChatSettings } from "./ChatSettings";
import { LogoForm } from "./LogoForm";
import { PhoneChangeForm } from "./PhoneChangeForm";

type SellerProfile = { businessName: string; slug: string; description: string | null; logoUrl: string | null; contactEmail: string | null; contactPhone: string | null; whatsappReady: boolean; chatInAppEnabled: boolean; chatWhatsappEnabled: boolean; status: string };
type PhoneRequest = { id: string; newPhone: string; status: string; decisionReason: string | null; createdAt: string };

export default async function SellerProfilePage() {
  const [profile, requests] = await Promise.all([
    api.get<SellerProfile>("/seller/profile"),
    api.get<PhoneRequest[]>("/seller/profile/phone-change-requests"),
  ]);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Profil toko"
        description="Informasi yang dilihat Buyer dan keamanan akun toko Anda."
        badge={<Pill tone={SELLER_STATUS[profile.status]?.tone}>{SELLER_STATUS[profile.status]?.label ?? profile.status}</Pill>}
        actions={<LinkButton href={`/store/${profile.slug}`} variant="secondary">Lihat halaman toko</LinkButton>}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="order-2 space-y-5 lg:order-1">
          <Card>
            <CardHeader title="Informasi toko" subtitle="Tampil di halaman toko Anda." />
            <form action={updateSellerProfile} className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Nama bisnis" required><Input name="businessName" required minLength={2} defaultValue={profile.businessName} /></Field>
              <Field label="Email kontak" required><Input name="contactEmail" type="email" required defaultValue={profile.contactEmail ?? ""} /></Field>
              <div className="sm:col-span-2"><Field label="Deskripsi toko" required><Textarea name="description" required rows={5} defaultValue={profile.description ?? ""} /></Field></div>
              <div className="sm:col-span-2"><SubmitButton className="w-full sm:w-auto">Simpan informasi</SubmitButton></div>
            </form>
          </Card>
          <PhoneChangeForm currentPhone={profile.contactPhone} requests={requests} />
          <ChatSettings inApp={profile.chatInAppEnabled} whatsapp={profile.chatWhatsappEnabled} phone={profile.contactPhone} phoneReady={profile.whatsappReady} />
          <ChangePasswordForm />
        </div>
        <div className="order-1 lg:order-2"><LogoForm businessName={profile.businessName} logoUrl={profile.logoUrl} /></div>
      </div>
    </div>
  );
}
