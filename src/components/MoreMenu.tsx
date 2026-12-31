"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Aksi yang jarang dipakai, dilipat supaya tombol utama halaman tetap menonjol. */
export function MoreMenu({ label = "Lainnya", children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-sand-300 bg-white px-4 text-sm font-bold text-sand-800 transition hover:bg-sand-50">
        {label}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {/* Tetap terpasang saat tertutup supaya form di dalamnya tidak hilang di tengah proses. */}
      <div className={`${open ? "" : "hidden"} absolute left-0 top-full z-30 mt-2 min-w-52 rounded-2xl border border-sand-200 bg-white p-1.5 shadow-lg sm:left-auto sm:right-0 [&_a]:flex [&_a]:min-h-10 [&_a]:w-full [&_a]:items-center [&_a]:rounded-xl [&_a]:px-3 [&_a]:text-sm [&_a]:font-bold [&_a]:text-sand-800 [&_a:hover]:bg-brand-50 [&_button]:flex [&_button]:min-h-10 [&_button]:w-full [&_button]:items-center [&_button]:rounded-xl [&_button]:px-3 [&_button]:text-sm [&_button]:font-bold [&_button]:text-sand-800 [&_button:hover]:bg-brand-50`}>
        {children}
      </div>
    </div>
  );
}
