"use client";

import { useState, type ReactNode } from "react";

const FIELD_ICON = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-sand-400" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;

export const SHOP_SEARCH_INPUT = "h-11 w-full rounded-full border border-sand-300 bg-white pl-11 pr-4 text-base text-sand-900 transition placeholder:text-sand-400 hover:border-sand-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25 sm:text-sm";
export const SHOP_SELECT = "h-11 w-full !rounded-full font-semibold lg:w-auto lg:min-w-40";

/**
 * Baris pencarian dan pilihan untuk katalog. Pencarian selalu terlihat; di HP
 * pilihan lain dilipat supaya produk langsung tampak.
 */
export function ShopFilterRow({ search, active = 0, label = "Filter", children }: { search: ReactNode; label?: string; /** Jumlah pilihan yang sedang dipakai. */ active?: number; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 gap-2">
        <div className="relative min-w-0 flex-1">{FIELD_ICON}{search}</div>
        {children && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold lg:hidden ${open || active ? "border-brand-600 bg-brand-50 text-brand-800" : "border-sand-300 bg-white text-sand-700"}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-[18px] w-[18px]" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>
          {label}{active > 0 && <span className="min-w-5 rounded-full bg-brand-600 px-1.5 py-0.5 text-center text-xs leading-4 text-white">{active}</span>}
        </button>}
      </div>
      {children && <div className={`${open ? "grid" : "hidden"} gap-2 sm:grid-cols-3 lg:flex lg:items-center`}>{children}</div>}
    </div>
  );
}
