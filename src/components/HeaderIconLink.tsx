"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** Ikon bulat di kepala halaman dengan angka kecil, mis. keranjang dan chat. */
export function HeaderIconLink({ href, label, count, unit, children }: { href: string; label: string; count: number; /** Satuan angkanya untuk pembaca layar. */ unit: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="nav-spin relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition hover:scale-105 hover:bg-brand-100"
      aria-label={`${label}, ${count} ${unit}`}
      title={label}
    >
      {children}
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.1rem] items-center justify-center rounded-full border-2 border-white bg-accent-600 px-1 py-0.5 text-[10px] font-extrabold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
