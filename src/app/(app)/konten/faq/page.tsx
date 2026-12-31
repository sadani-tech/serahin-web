import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import { PageHeader, Tabs } from "@/components/page";
import { FaqManager } from "./FaqManager";

export const dynamic = "force-dynamic";

type FaqRow = {
  id: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  aktif: boolean;
  campaignId: string | null;
};

export default async function FaqPage() {
  const [session, faqs, campaigns] = await Promise.all([
    getSession(),
    api.listAll<FaqRow>("/cms/faq"),
    api.listAll<{ id: string; namaProduk: string }>("/pre-orders"),
  ]);
  const admin = session?.role === "ADMIN";

  return (
    <div className="space-y-5">
      <PageHeader
        title={admin ? "Konten" : "FAQ"}
        description={admin ? "Isi yang tampil di halaman publik Serahin." : "Jawab pertanyaan yang sering masuk supaya Buyer tidak perlu bertanya lewat chat."}
      />
      {admin && <Tabs label="Bagian konten" items={[
        { href: "/konten", label: "Halaman", active: false },
        { href: "/konten/faq", label: "FAQ", active: true },
        { href: "/konten/testimoni", label: "Testimoni", active: false },
      ]} />}
      <FaqManager faqs={faqs} campaigns={campaigns} />
    </div>
  );
}
