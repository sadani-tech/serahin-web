"use client";

import { useState, useTransition } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { Pill } from "@/components/page";
import { Button } from "@/components/ui";
import { toggleFormAktif } from "../actions";

export function FormPublikControl({
  campaignId,
  formToken,
  aktif,
  bisaAktif,
}: {
  campaignId: string;
  formToken: string;
  aktif: boolean;
  bisaAktif: boolean; // kampanye masih Open
}) {
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  useOverlayWhilePending(pending);
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/po/${formToken}`
      : `/po/${formToken}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* salin manual */
    }
  }

  const efektifAktif = aktif && bisaAktif;

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-sand-900">Link pemesanan</h2>
          <Pill tone={efektifAktif ? "good" : "muted"}>{efektifAktif ? "Menerima pesanan" : "Ditutup"}</Pill>
        </div>
        <p className="mt-0.5 text-sm text-sand-500">{bisaAktif ? "Bagikan link ini ke calon pembeli." : "Link hanya menerima pesanan saat Batch PO berstatus Dibuka."}</p>
      </div>

      <div className="flex gap-2">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link pemesanan"
          className="min-w-0 flex-1 rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-xs text-sand-700"
        />
        <Button type="button" variant="secondary" onClick={copy}>
          {copied ? "Tersalin" : "Salin"}
        </Button>
      </div>

      {bisaAktif && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => { toggleFormAktif(campaignId, !aktif); })}
          className={`min-h-10 w-full rounded-full text-sm font-bold transition disabled:opacity-50 ${aktif ? "border border-sand-300 text-sand-700 hover:bg-sand-50" : "bg-brand-600 text-white hover:bg-brand-700"}`}
        >
          {pending ? "Menyimpan…" : aktif ? "Berhenti menerima pesanan" : "Mulai menerima pesanan"}
        </button>
      )}
    </div>
  );
}
