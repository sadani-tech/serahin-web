"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { rememberList } from "@/lib/list-return";

export type PageMeta = { page: number; totalPages: number; total: number; limit?: number };

/**
 * Navigasi halaman yang sama di semua daftar. Tautan dibangun dari alamat
 * sekarang, jadi filter dan tab yang aktif tetap terbawa. Alamatnya diingat
 * supaya kembali ke daftar ini membuka halaman yang sama.
 */
export function Pagination({ meta, unit = "data", param = "page", className = "" }: { meta: PageMeta; unit?: string; param?: string; className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const href = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page <= 1) params.delete(param);
    else params.set(param, String(page));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const total = Math.max(1, meta.totalPages);
  // Isi halaman terakhir habis (dihapus atau sudah diproses): mundur ke halaman yang masih berisi.
  const overflow = meta.page > total ? href(total) : null;
  const router = useRouter();
  useEffect(() => {
    if (overflow) router.replace(overflow, { scroll: false });
    else rememberList(pathname, searchParams);
  }, [overflow, pathname, router, searchParams]);
  if (meta.total === 0 || overflow) return null;
  const pages = [...new Set([1, meta.page - 1, meta.page, meta.page + 1, total])].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const range = meta.limit ? `${(meta.page - 1) * meta.limit + 1}–${Math.min(meta.page * meta.limit, meta.total)} dari ${meta.total} ${unit}` : `${meta.total} ${unit}`;
  const arrow = "grid h-10 w-10 place-items-center rounded-full border border-sand-300 bg-white text-sand-700 transition hover:border-brand-400 hover:text-brand-700";
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 text-sm text-sand-500 ${className}`}>
      <p>{range}</p>
      {total > 1 && (
        <nav aria-label="Halaman" className="flex items-center gap-1">
          {meta.page > 1 ? <Link href={href(meta.page - 1)} aria-label="Halaman sebelumnya" className={arrow}><Chevron left /></Link> : <span className={`${arrow} pointer-events-none opacity-40`}><Chevron left /></span>}
          {pages.map((page, i) => (
            <span key={page} className="flex items-center gap-1">
              {i > 0 && page - pages[i - 1] > 1 && <span className="px-1">…</span>}
              {page === meta.page
                ? <span aria-current="page" className="grid h-10 min-w-10 place-items-center rounded-full bg-brand-600 px-2 font-bold tabular-nums text-white">{page}</span>
                : <Link href={href(page)} aria-label={`Halaman ${page}`} className="grid h-10 min-w-10 place-items-center rounded-full px-2 font-bold tabular-nums text-sand-600 transition hover:bg-brand-50 hover:text-brand-700">{page}</Link>}
            </span>
          ))}
          {meta.page < total ? <Link href={href(meta.page + 1)} aria-label="Halaman berikutnya" className={arrow}><Chevron /></Link> : <span className={`${arrow} pointer-events-none opacity-40`}><Chevron /></span>}
        </nav>
      )}
    </div>
  );
}

function Chevron({ left }: { left?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d={left ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} /></svg>;
}
