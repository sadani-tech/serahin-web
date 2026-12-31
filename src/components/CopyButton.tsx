"use client";

import { useState } from "react";

/** Tombol salin ke clipboard dengan feedback singkat "Tersalin". */
export function CopyButton({
  text,
  label = "Salin",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard tidak tersedia (mis. konteks non-HTTPS) — abaikan diam-diam
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className={`min-h-10 rounded-full border border-sand-300 bg-white px-4 text-sm font-bold text-sand-800 hover:bg-sand-50 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {copied ? "Tersalin" : label}
    </button>
  );
}
