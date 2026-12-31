import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { SerahinLogo } from "@/components/brand";
import { PageIcon } from "@/components/page";
import { PublicFooter } from "@/components/PublicFooter";
import { IconSprite } from "@/components/revamp/IconSprite";

const SIDE = {
  buyer: { image: "/revamp/hero-buyer.webp", title: "Pesan sekarang, pantau sampai barang tiba.", copy: "Tagihan, pembayaran, dan pengiriman semua pesanan Anda ada di satu akun.", back: { href: "/catalog", label: "Kembali belanja" } },
  seller: { image: "/revamp/girl-seller-img.webp", title: "Kelola pre-order dari satu tempat.", copy: "Pesanan, pembayaran, dan produksi tercatat rapi tanpa spreadsheet.", back: { href: "/", label: "Kembali ke beranda" } },
  admin: { image: null, title: "Panel pengelola Serahin", copy: "Khusus tim internal.", back: { href: "/", label: "Kembali ke beranda" } },
} as const;

/** Kerangka halaman masuk, daftar, aktivasi, dan atur ulang kata sandi untuk ketiga peran. */
export function AuthShell({
  title,
  copy,
  audience = "buyer",
  legal = false,
  children,
}: {
  title: ReactNode;
  copy: string;
  audience?: keyof typeof SIDE;
  /** Kalimat persetujuan kebijakan di bawah form masuk. */
  legal?: boolean;
  children: ReactNode;
}) {
  const side = SIDE[audience];
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <IconSprite />
      <main className="dashboard-main mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:py-8">
        <aside aria-hidden="true" className={`relative hidden min-h-[36rem] overflow-hidden rounded-3xl lg:block ${side.image ? "bg-brand-200" : "bg-gradient-to-br from-sun-200 via-sun-300 to-sun-400"}`}>
          {side.image && (
            <>
              <Image src={side.image} alt="" fill sizes="(min-width: 1024px) 36rem, 1px" className="object-cover" />
              <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-brand-900 via-brand-900/70 to-transparent" />
            </>
          )}
          <div className={`absolute inset-x-0 bottom-0 p-8 ${side.image ? "text-white" : "text-sand-900"}`}>
            <p className="font-head max-w-md text-3xl font-bold leading-tight">{side.title}</p>
            <p className={`mt-2 max-w-md text-base leading-7 ${side.image ? "text-white/85" : "text-sand-800"}`}>{side.copy}</p>
          </div>
        </aside>

        <section className="flex flex-col" aria-labelledby="auth-title">
          <div className="flex items-center justify-between gap-4">
            <SerahinLogo href="/" size="sm" />
            <Link href={side.back.href} className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-900"><PageIcon name="back" className="h-4 w-4" />{side.back.label}</Link>
          </div>
          <div className="mx-auto my-auto w-full max-w-md py-6 lg:py-10">
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm sm:p-8">
              <h1 id="auth-title" className="text-2xl font-extrabold tracking-tight text-sand-900 sm:text-[1.75rem] sm:leading-9">{title}</h1>
              <p className="mb-6 mt-1.5 text-sm leading-6 text-sand-600">{copy}</p>
              {children}
            </div>
            {legal && (
              <p className="mt-4 text-center text-sm leading-6 text-sand-500">
                Dengan masuk, Anda menyetujui <Link href="/terms" className="font-semibold text-sand-700 underline underline-offset-2">Syarat &amp; Ketentuan</Link> dan <Link href="/privacy" className="font-semibold text-sand-700 underline underline-offset-2">Kebijakan Privasi</Link>.
              </p>
            )}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
