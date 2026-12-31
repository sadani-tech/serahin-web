"use client";

import { useEffect, useRef, type ReactNode } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])';

/**
 * Panel checkout di atas katalog: lembar bawah di HP, dialog di layar lebar.
 * Tetap terpasang saat ditutup supaya isian (bukti transfer, metode bayar)
 * tidak hilang ketika pembeli kembali menambah produk.
 */
export function CheckoutSheet({ open, paused, title, onClose, children, footer }: {
  open: boolean;
  /** Dialog lain sedang tampil di atasnya; Escape dan Tab milik dialog itu. */
  paused: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open || paused) return;
    function onKeyDown(event: KeyboardEvent) {
      // Foto QRIS yang diperbesar tampil di dalam panel ini dan menangani tombolnya sendiri.
      if (panel.current?.querySelector('[role="dialog"]')) return;
      if (event.key === "Escape") return onClose();
      if (event.key !== "Tab") return;
      const items = [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open, paused]);

  return (
    <div
      className={`fixed inset-0 z-[110] !m-0 items-end justify-center bg-sand-900/50 backdrop-blur-sm sm:items-center sm:p-4 ${open ? "flex" : "hidden"}`}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-heading"
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-h-[min(90dvh,860px)] sm:max-w-xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-sand-100 px-5 py-3.5">
          <h2 id="checkout-heading" className="font-head text-xl font-extrabold tracking-tight text-sand-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup dan kembali memilih produk" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sand-500 hover:bg-sand-100 hover:text-sand-900">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        <div className="shrink-0 border-t border-sand-100 bg-white px-5 pt-3" style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}>{footer}</div>
      </div>
    </div>
  );
}
