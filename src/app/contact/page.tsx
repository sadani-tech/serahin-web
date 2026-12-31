import type { Metadata } from "next";
import Link from "next/link";
import { PageIcon } from "@/components/page";
import { PublicFaq } from "@/components/PublicFaq";
import { PublicFooter } from "@/components/PublicFooter";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { publicSite } from "@/lib/public-site";

export const metadata: Metadata = {
  title: "Bantuan Serahin",
  description: "Kontak dukungan dan jawaban untuk pertanyaan seputar pesanan dan pembayaran Serahin.",
  alternates: { canonical: "/contact" },
};

const CARD = "flex items-start gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5";
const ICON = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700";

export default function ContactPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-sand-900 sm:text-3xl">Bantuan</h1>
        <p className="mt-2 text-base leading-7 text-sand-600">Untuk kendala pesanan, sertakan nama Batch PO dan nama pemesan agar lebih cepat dibantu.</p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <a href={`tel:${publicSite.phoneHref}`} className={`${CARD} transition hover:border-brand-300`}>
            <span className={ICON}><PageIcon name="chat" /></span>
            <span><span className="block text-sm text-sand-500">Telepon dan WhatsApp</span><strong className="mt-0.5 block text-base text-sand-900">{publicSite.phoneDisplay}</strong></span>
          </a>
          <a href={`mailto:${publicSite.email}`} className={`${CARD} transition hover:border-brand-300`}>
            <span className={ICON}><PageIcon name="mail" /></span>
            <span className="min-w-0"><span className="block text-sm text-sand-500">Email</span><strong className="mt-0.5 block break-words text-base text-sand-900">{publicSite.email}</strong></span>
          </a>
        </div>
        <p className="mt-4 text-sm leading-6 text-sand-600">Tim Serahin tidak pernah meminta kata sandi, PIN, OTP, atau nomor kartu lengkap. Alamat kami: {publicSite.location}.</p>

        <h2 className="mb-3 mt-10 text-lg font-extrabold text-sand-900">Pertanyaan yang sering diajukan</h2>
        <PublicFaq />
        <p className="mt-4 text-sm text-sand-600">Baca juga <Link href="/refund-policy" className="font-bold text-brand-700 hover:underline">Kebijakan Refund</Link> untuk pembatalan dan pengembalian dana.</p>
      </main>
      <PublicFooter />
    </div>
  );
}
