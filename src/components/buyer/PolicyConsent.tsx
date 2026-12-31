"use client";

import Link from "next/link";

const LINK = "font-bold text-brand-700 underline underline-offset-2";

/** Persetujuan kebijakan sebelum pesanan dibuat. */
export function PolicyConsent({ checked, onChange, missing = false, disabled = false, name }: { checked: boolean; onChange: (checked: boolean) => void; missing?: boolean; disabled?: boolean; name?: string }) {
  return (
    <div>
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm leading-6 text-sand-700 ${missing ? "border-rose-300 bg-rose-50" : "border-sand-200 bg-white"}`}
        // Lihat OptionCard: ketukan ditangani di label, kecuali tepat di kotak atau tautannya.
        onClick={(e) => { if ((e.target as HTMLElement).closest("a, input")) return; e.preventDefault(); if (!disabled) onChange(!checked); }}
      >
        <input type="checkbox" name={name} value="1" required={Boolean(name)} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
        <span>
          Saya menyetujui <Link href="/terms" target="_blank" className={LINK}>Syarat &amp; Ketentuan</Link>, <Link href="/privacy" target="_blank" className={LINK}>Kebijakan Privasi</Link>, dan <Link href="/refund-policy" target="_blank" className={LINK}>Kebijakan Refund</Link>.
        </span>
      </label>
      {missing && <p role="alert" className="mt-1.5 text-sm font-semibold text-rose-700">Centang persetujuan ini dulu untuk melanjutkan.</p>}
    </div>
  );
}
