"use client";

import { useId, useState } from "react";
import { Button, Input } from "@/components/ui";

/** Daftar pilihan ukuran. */
export function SizeOptionsInput({ value, onChange }: { value: string[]; onChange: (sizes: string[]) => void }) {
  const [text, setText] = useState("");
  const labelId = useId();

  const add = () => {
    const size = text.trim();
    if (size && !value.some((other) => other.toLowerCase() === size.toLowerCase())) onChange([...value, size]);
    setText("");
  };

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-1.5 text-sm font-semibold text-sand-700">Ukuran</p>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((size) => (
            <span key={size} className="inline-flex items-center gap-1 rounded-full bg-sand-100 py-1 pl-3 pr-1 text-sm font-semibold text-sand-800">
              {size}
              <button type="button" onClick={() => onChange(value.filter((other) => other !== size))} aria-label={`Hapus ukuran ${size}`} className="flex h-6 w-6 items-center justify-center rounded-full text-sand-400 hover:bg-sand-300 hover:text-sand-700">×</button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input value={text} aria-label="Nama ukuran" onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="Contoh: 39 atau XL" />
        <Button type="button" variant="secondary" onClick={add} className="shrink-0">Tambah</Button>
      </div>
    </div>
  );
}
