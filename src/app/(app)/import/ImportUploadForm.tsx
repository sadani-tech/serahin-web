"use client";

import { useActionState, useState, type ReactNode } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { Button, FormError, Input, Select } from "@/components/ui";
import { uploadImport } from "./actions";
import { type ImportUploadState } from "./constants";

export function ImportUploadForm({
  mode,
  campaigns,
  fixedCampaignId,
}: {
  mode: "KAMPANYE_PENUH" | "PESANAN";
  campaigns?: { id: string; namaProduk: string }[];
  fixedCampaignId?: string;
}) {
  const [state, formAction, pending] = useActionState<ImportUploadState, FormData>(uploadImport, undefined);
  useOverlayWhilePending(pending);
  const [campaignId, setCampaignId] = useState(fixedCampaignId ?? "");
  const full = mode === "KAMPANYE_PENUH";
  const chooseCampaign = !full && !fixedCampaignId;
  const templateHref = full
    ? "/api/import/template?mode=A"
    : campaignId ? `/api/import/template?mode=B&campaign=${campaignId}` : null;
  let step = 0;

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && <FormError message={state.error} />}
      <input type="hidden" name="mode" value={mode} />
      {fixedCampaignId && <input type="hidden" name="targetCampaignId" value={fixedCampaignId} />}

      {chooseCampaign && (
        <Step number={++step} title="Pilih Batch PO tujuan">
          <Select name="targetCampaignId" aria-label="Batch PO tujuan" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} required>
            <option value="">Pilih Batch PO</option>
            {campaigns?.map((c) => <option key={c.id} value={c.id}>{c.namaProduk}</option>)}
          </Select>
        </Step>
      )}
      <Step number={++step} title="Unduh template, lalu isi datanya" description={full ? "Template berisi lembar Batch PO, varian, pesanan, dan pembayaran." : "Template berisi lembar pesanan dan pembayaran untuk Batch PO ini."}>
        {templateHref
          ? <a href={templateHref} className="inline-flex min-h-10 items-center rounded-full border border-sand-300 bg-white px-4 text-sm font-bold text-sand-800 hover:bg-sand-50">Unduh template</a>
          : <p className="text-sm text-sand-500">Pilih Batch PO dulu.</p>}
      </Step>
      <Step number={++step} title="Unggah file yang sudah diisi" description="Isinya ditampilkan dulu untuk diperiksa. Belum ada data yang disimpan di langkah ini.">
        <Input name="file" type="file" aria-label="File yang sudah diisi" accept=".xlsx,.xls,.csv" required />
        <Button type="submit" disabled={pending} className="mt-4 min-h-11">{pending ? "Mengunggah…" : "Unggah dan periksa"}</Button>
      </Step>
    </form>
  );
}

function Step({ number, title, description, children }: { number: number; title: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 sm:gap-4">
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sun-200 text-sm font-extrabold text-sand-900">{number}</span>
      <div className="min-w-0 flex-1 pt-1">
        <h2 className="text-base font-extrabold text-sand-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-sand-500">{description}</p>}
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
