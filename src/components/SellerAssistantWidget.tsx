"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, IconSprite } from "@/components/revamp/IconSprite";
import { SELLER_ASSISTANT_CATEGORIES, type AssistantCategory, type AssistantQA } from "@/lib/seller-assistant-content";

/**
 * Support Assistant Seller — widget bantuan mandiri, BUKAN AI dan BUKAN
 * diteruskan ke Admin internal. Murni menavigasi skenario statis dari
 * src/lib/seller-assistant-content.ts (kategori → pertanyaan → jawaban),
 * plus pencarian kata kunci sederhana di seluruh skenario. Tombolnya ada di
 * bilah atas (AppShell.tsx, hanya untuk Seller), bukan melayang di atas isi
 * halaman, supaya tidak menutupi angka dan tombol di tabel.
 */

type View = { kind: "categories" } | { kind: "category"; category: AssistantCategory } | { kind: "answer"; category: AssistantCategory; item: AssistantQA };

export function SellerAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ kind: "categories" });
  const [query, setQuery] = useState("");

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const results: { category: AssistantCategory; item: AssistantQA }[] = [];
    for (const category of SELLER_ASSISTANT_CATEGORIES) {
      for (const item of category.qa) {
        if (item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)) {
          results.push({ category, item });
        }
      }
    }
    return results;
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function openWidget() {
    setOpen(true);
    setView({ kind: "categories" });
    setQuery("");
  }

  function closeWidget() {
    setOpen(false);
  }

  function goBack() {
    if (view.kind === "answer") setView({ kind: "category", category: view.category });
    else if (view.kind === "category") setView({ kind: "categories" });
  }

  return (
    <>
      <IconSprite />
      <button
        type="button"
        onClick={() => (open ? closeWidget() : openWidget())}
        aria-label={open ? "Tutup bantuan" : "Buka bantuan"}
        aria-expanded={open}
        className={`inline-flex h-11 items-center gap-2 rounded-full border px-3 text-sm font-bold transition sm:px-4 ${open ? "border-brand-500 bg-brand-50 text-brand-800" : "border-sand-200 bg-white text-sand-700 shadow-sm hover:border-brand-300 hover:text-brand-700"}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2-2.5 3.7M12 17h.01" /></svg>
        <span className="hidden sm:inline">Bantuan</span>
      </button>

      {open && createPortal(
        <>
        <div className="fixed inset-0 z-40 bg-sand-900/40 sm:hidden" onClick={closeWidget} aria-hidden="true" />
        <div
          role="dialog"
          aria-label="Bantuan"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80dvh] flex-col overflow-hidden rounded-t-3xl border border-sand-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-[4.5rem] sm:max-h-[70vh] sm:w-96 sm:rounded-2xl"
        >
          <div className="flex shrink-0 items-center gap-3 border-b border-sand-100 px-4 py-3">
            {view.kind !== "categories" ? (
              <button type="button" onClick={goBack} aria-label="Kembali" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sand-500 hover:bg-sand-100">
                <Icon name="chev-left" className="h-4 w-4" />
              </button>
            ) : (
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">?</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-sand-900">
                {view.kind === "categories" ? "Bantuan" : view.category.label}
              </p>
              <p className="truncate text-[11px] text-sand-500">Cari jawaban seputar fitur Seller</p>
            </div>
            <button type="button" onClick={closeWidget} aria-label="Tutup" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sand-400 hover:bg-sand-100 hover:text-sand-600">
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>

          {view.kind === "categories" && (
            <div className="border-b border-sand-100 p-3">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sand-400">
                  <Icon name="search" className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari, contoh: DP atau produk"
                  className="w-full rounded-xl border border-sand-300 py-2 pl-9 pr-3 text-sm text-sand-900 placeholder:text-sand-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {view.kind === "categories" && searchResults !== null && (
              <ul className="divide-y divide-sand-100">
                {searchResults.length === 0 ? (
                  <li className="px-4 py-6 text-center text-sm text-sand-500">Tidak ada jawaban yang cocok. Coba kata kunci lain.</li>
                ) : (
                  searchResults.map(({ category, item }) => (
                    <li key={`${category.id}-${item.q}`}>
                      <button
                        type="button"
                        onClick={() => setView({ kind: "answer", category, item })}
                        className="flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left hover:bg-sand-50"
                      >
                        <span className="text-xs font-bold text-brand-700">{category.label}</span>
                        <span className="text-sm font-semibold text-sand-800">{item.q}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}

            {view.kind === "categories" && searchResults === null && (
              <ul className="divide-y divide-sand-100">
                {SELLER_ASSISTANT_CATEGORIES.map((category) => (
                  <li key={category.id}>
                    <button
                      type="button"
                      onClick={() => setView({ kind: "category", category })}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sand-50"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon name={category.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-bold text-sand-800">{category.label}</span>
                      <Icon name="chev-right" className="h-4 w-4 shrink-0 text-sand-300" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {view.kind === "category" && (
              <ul className="divide-y divide-sand-100">
                {view.category.qa.map((item) => (
                  <li key={item.q}>
                    <button
                      type="button"
                      onClick={() => setView({ kind: "answer", category: view.category, item })}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sand-50"
                    >
                      <span className="min-w-0 flex-1 text-sm font-semibold text-sand-800">{item.q}</span>
                      <Icon name="chev-right" className="h-4 w-4 shrink-0 text-sand-300" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {view.kind === "answer" && (
              <div className="px-4 py-4">
                <p className="text-sm font-extrabold text-sand-900">{view.item.q}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-sand-700">{view.item.a}</p>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-sand-100 bg-sand-50 px-4 py-2.5 text-center text-[11px] text-sand-500">
            Jawaban siap pakai tentang fitur Serahin. Belum terjawab? Kirim lewat menu Kritik &amp; Saran.
          </div>
        </div>
        </>,
        document.body,
      )}
    </>
  );
}
