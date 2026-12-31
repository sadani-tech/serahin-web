"use client";

import type { ReactNode } from "react";

/** Pilihan radio berbentuk kartu, dipakai di keranjang, checkout, dan halaman bayar. */
export function OptionCard({ name, value, checked, onSelect, title, description, warning, disabled = false, children }: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  description?: ReactNode;
  /** Alasan pilihan ini tidak bisa dipakai. */
  warning?: ReactNode;
  disabled?: boolean;
  /** Isian lanjutan, tampil hanya saat pilihan ini aktif. */
  children?: ReactNode;
}) {
  const active = checked && !disabled;
  return (
    <div className={`rounded-xl border transition ${active ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : disabled ? "border-sand-200 bg-sand-50" : "border-sand-200 bg-white hover:border-sand-400"}`}>
      {/* Beberapa browser di dalam aplikasi (contohnya WhatsApp di iPhone) tidak
          meneruskan ketukan pada label ke input di dalamnya, jadi pilihan
          ditangani di label. Ketukan tepat di input dibiarkan normal: bila
          dibatalkan, browser mengembalikan tanda pilihnya. */}
      <label
        onClick={(e) => { if (e.target instanceof HTMLInputElement) return; e.preventDefault(); if (!disabled) onSelect(); }}
        className={`flex items-start gap-3 p-3.5 text-sm ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
      >
        <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={onSelect} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
        <span className="min-w-0">
          <span className={`block font-bold ${disabled ? "text-sand-500" : "text-sand-900"}`}>{title}</span>
          {description && <span className="mt-0.5 block leading-5 text-sand-600">{description}</span>}
          {warning && <span className="mt-1 block font-semibold leading-5 text-rose-700">{warning}</span>}
        </span>
      </label>
      {active && children && <div className="px-3.5 pb-3.5 pl-10">{children}</div>}
    </div>
  );
}
