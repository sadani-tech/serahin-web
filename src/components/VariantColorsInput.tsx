"use client";

import { useState } from "react";
import { Input } from "@/components/ui";

// Input opsi warna varian (chips). Nilai berupa array nama warna.
export function VariantColorsInput({
  value,
  onChange,
  kind = "warna",
}: {
  value: string[];
  onChange: (warna: string[]) => void;
  kind?: "warna" | "ukuran";
}) {
  const [text, setText] = useState("");

  const add = () => {
    const t = text.trim();
    if (t && !value.some((w) => w.toLowerCase() === t.toLowerCase())) {
      onChange([...value, t]);
    }
    setText("");
  };
  const remove = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((c, i) => (
            <span
              key={`${c}-${i}`}
              className="inline-flex items-center gap-1 rounded-full bg-sand-100 py-1 pl-3 pr-1 text-sm font-semibold text-sand-800"
            >
              {c}
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label={`Hapus ${c}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-sand-400 hover:bg-sand-300 hover:text-sand-700"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={kind === "ukuran" ? "Contoh: 39 atau XL" : "Contoh: Merah"}
        />
        <button
          type="button"
          onClick={add}
          className="shrink-0 rounded-full border border-sand-300 bg-white px-4 text-sm font-bold text-sand-800 hover:bg-sand-50"
        >
          Tambah
        </button>
      </div>
    </div>
  );
}
