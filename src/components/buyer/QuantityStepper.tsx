"use client";

const BUTTON = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold text-brand-800 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-sand-300 disabled:hover:bg-transparent";

/** Tombol kurang, angka, tambah. Sama di keranjang, katalog PO, dan checkout. */
export function QuantityStepper({ value, label, onChange, max, min = 0, disabled = false, wide = false }: {
  value: number;
  /** Nama barang untuk pembaca layar. */
  label: string;
  onChange: (value: number) => void;
  max?: number;
  min?: number;
  disabled?: boolean;
  /** Memenuhi lebar kartu. */
  wide?: boolean;
}) {
  return (
    <div className={`items-center justify-between rounded-full border border-sand-200 bg-white p-0.5 ${wide ? "flex w-full" : "inline-flex"}`}>
      <button type="button" className={BUTTON} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label={`Kurangi jumlah ${label}`}>−</button>
      <output className="min-w-8 text-center text-sm font-extrabold tabular-nums text-sand-900" aria-label={`Jumlah ${label}`}>{value}</output>
      <button type="button" className={BUTTON} disabled={disabled || (max !== undefined && value >= max)} onClick={() => onChange(value + 1)} aria-label={`Tambah jumlah ${label}`}>+</button>
    </div>
  );
}
