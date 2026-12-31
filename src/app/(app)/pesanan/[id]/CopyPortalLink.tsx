"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function CopyPortalLink({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const [url] = useState(() => typeof window === "undefined" ? "" : `${window.location.origin}/portal/${token}`);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard bisa gagal (izin) — biarkan pengguna menyalin manual dari input.
    }
  }

  return (
    <div>
      <h2 className="text-base font-extrabold text-sand-900">Link untuk pembeli</h2>
      <p className="mb-3 mt-0.5 text-sm text-sand-500">Pembeli bisa melihat status dan membayar dari link ini tanpa login.</p>
      <div className="flex gap-2">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link portal pembeli"
          className="min-w-0 flex-1 rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-xs text-sand-700"
        />
        <Button type="button" variant="secondary" onClick={copy}>
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>
    </div>
  );
}
