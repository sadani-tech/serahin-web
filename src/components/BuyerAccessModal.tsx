"use client";

import { useEffect, useRef } from "react";
import { GoogleBuyerSignIn } from "@/components/GoogleBuyerSignIn";
import { LinkButton } from "@/components/ui";

export function BuyerAccessModal({
  callbackUrl,
  onClose,
  switchingAccount = false,
}: {
  callbackUrl: string;
  onClose: () => void;
  switchingAccount?: boolean;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const query = `callbackUrl=${encodeURIComponent(callbackUrl)}`;

  useEffect(() => {
    closeButton.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", escape);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center overflow-y-auto bg-sand-900/40 p-4 backdrop-blur-[2px] sm:items-center" role="dialog" aria-modal="true" aria-labelledby="buyer-access-title">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Tutup dialog masuk" onClick={onClose} />
      <section className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
          <div>
            <h2 id="buyer-access-title" className="text-xl font-extrabold tracking-tight text-sand-900">Masuk untuk menyelesaikan pesanan</h2>
            <p className="mt-1.5 text-sm leading-6 text-sand-600">
              {switchingAccount
                ? "Anda sedang memakai akun Seller atau Admin. Masuk sebagai Buyer agar pesanan tercatat di akun yang tepat."
                : "Pilihan barang Anda tersimpan. Setelah masuk, Anda kembali ke halaman ini."}
            </p>
          </div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Kembali memilih produk" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sand-200 text-sand-500 hover:bg-sand-50 hover:text-sand-900">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </div>
        <div className="space-y-3 p-5 sm:p-6">
          <LinkButton href={`/api/auth/switch?${query}`} className="min-h-12 w-full text-base">Masuk sebagai Buyer</LinkButton>
          <LinkButton href={`/api/auth/switch?mode=register&${query}`} variant="secondary" className="min-h-12 w-full text-base">Daftar akun Buyer</LinkButton>
          <GoogleBuyerSignIn callbackUrl={callbackUrl} />
        </div>
      </section>
    </div>
  );
}
