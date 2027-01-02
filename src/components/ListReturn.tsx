"use client";

import Link from "next/link";
import { useListReturn, type ListLink } from "@/lib/list-return";

/** Tautan kembali ke daftar, tepat di halaman dan filter yang tadi dibuka. */
export function BackLink({ back, also, icon }: { back: ListLink; also?: ListLink[]; icon: React.ReactNode }) {
  const { href, label } = useListReturn(back, also);
  return (
    <Link href={href} className="-ml-1 mb-2 inline-flex min-h-8 items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-900">
      {icon}{label}
    </Link>
  );
}

/** Isian tersembunyi untuk form yang kembali ke daftar setelah disimpan; dibaca `returnPath`. */
export function ReturnToList({ list }: { list: string }) {
  const { href } = useListReturn({ href: list, label: "" });
  return <input type="hidden" name="returnTo" value={href} />;
}
