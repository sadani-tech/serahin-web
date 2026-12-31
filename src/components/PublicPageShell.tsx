import type { ReactNode } from "react";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { PublicFooter } from "@/components/PublicFooter";

/** Halaman informasi dan kebijakan: judul, pengantar, lalu isi dengan lebar baca yang nyaman. */
export function PublicPageShell({
  title,
  intro,
  note,
  children,
}: {
  title: string;
  intro?: string;
  /** Keterangan kecil di bawah judul, contohnya versi kebijakan atau tanggal pembaruan. */
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />
      <main className="dashboard-main mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <header>
          <h1 className="text-2xl font-extrabold tracking-tight text-sand-900 sm:text-3xl">{title}</h1>
          {intro && <p className="mt-2 text-base leading-7 text-sand-600">{intro}</p>}
          {note && <p className="mt-2 text-sm text-sand-500">{note}</p>}
        </header>
        <article className="prose-serahin mt-6 rounded-2xl border border-sand-200 bg-white p-5 shadow-sm sm:p-8">
          {children}
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
