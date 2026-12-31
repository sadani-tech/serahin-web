"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui";

/** Isian kata sandi dengan tombol tampilkan/sembunyikan yang cukup besar untuk disentuh. */
export function PasswordInput(props: ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <Input {...props} type={shown ? "text" : "password"} className={`min-h-11 pr-28 ${props.className ?? ""}`} />
      <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} className="absolute inset-y-0 right-1 my-auto h-9 rounded-full px-3 text-sm font-bold text-brand-700 hover:bg-brand-50">
        {shown ? "Sembunyikan" : "Tampilkan"}
      </button>
    </span>
  );
}
