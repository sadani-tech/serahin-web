"use client";

import { ProductThumb } from "@/components/ProductThumb";

/** Pilihan varian atau ukuran berbentuk chip, dengan foto kecil bila variannya punya. */
export function ChoiceGroup({ label, name, value, onChange, options }: { label: string; name: string; value: string; onChange: (value: string) => void; options: { value: string; label: string; muted?: boolean; image?: string }[] }) {
  // Satu bentuk untuk semua pilihan, walau hanya sebagian yang punya foto.
  const withPhotos = options.some((option) => option.image);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-sand-900">{label}{!value && <span className="font-semibold text-accent-700"> · pilih satu</span>}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <label key={option.value} onClick={(event) => { event.preventDefault(); onChange(option.value); }} className={`inline-flex cursor-pointer items-center border text-sm font-bold transition ${!withPhotos ? "min-h-10 rounded-full px-4" : `gap-2 rounded-xl py-1 pr-3.5 ${option.image ? "pl-1" : "min-h-[3.125rem] pl-3.5"}`} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${active ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600" : `border-sand-300 bg-white hover:border-sand-400 ${option.muted ? "text-sand-400" : "text-sand-700"}`}`}>
              <input type="radio" name={name} value={option.value} checked={active} onChange={() => onChange(option.value)} className="sr-only" />
              {option.image && <ProductThumb src={option.image} size={40} className="h-10 w-10 rounded-lg object-cover" />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
