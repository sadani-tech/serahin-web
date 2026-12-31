"use client";

import { useState } from "react";
import { Button, Select, Textarea } from "@/components/ui";
import { CAMPAIGN_STATUS_LABEL, CAMPAIGN_STATUS_ORDER } from "@/lib/domain";
import { CampaignStatus } from "@/lib/types";
import { changePreorderStatus } from "../actions";

export function StatusControl({
  campaignId,
  current,
}: {
  campaignId: string;
  current: CampaignStatus;
}) {
  const [target, setTarget] = useState<CampaignStatus>(current);
  const [error, setError] = useState<string>();
  const changed = target !== current;
  const action = changePreorderStatus.bind(null, campaignId);

  return (
    <form
      action={async (formData: FormData) => {
        const result = await action(formData);
        setError(result?.error);
      }}
      className="space-y-3"
    >
      <div>
        <h2 className="text-base font-extrabold text-sand-900">Tahap Batch PO</h2>
        <p className="mb-3 mt-0.5 text-sm text-sand-500">Setiap perubahan otomatis masuk ke timeline.</p>
          <Select
            name="status"
            aria-label="Tahap Batch PO"
            value={target}
            onChange={(e) => setTarget(e.target.value as CampaignStatus)}
          >
            {/* DRAFT bukan target yang bisa dipilih (v2.3.9 FR-42.15) — hanya
                ditampilkan apa adanya supaya status saat ini tidak salah
                tampil, lalu Seller pindah manual ke Open untuk publish. */}
            {current === "DRAFT" && (
              <option value="DRAFT" disabled>{CAMPAIGN_STATUS_LABEL.DRAFT} (belum dipublikasikan)</option>
            )}
            {CAMPAIGN_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {CAMPAIGN_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
      </div>
      {changed && (
        <Textarea
          name="catatan"
          rows={2}
          placeholder="Catatan (opsional), misalnya alasan perubahan"
        />
      )}
      {error && <p className="text-sm text-rose-700">{error}</p>}
      {changed && <Button type="submit" className="w-full">Simpan tahap</Button>}
    </form>
  );
}
