"use client";

import { useRef, useState } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { MILESTONE_LABEL } from "@/lib/domain";
import { addTimelineEntry } from "../actions";

export function TimelineForm({ campaignId }: { campaignId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const action = addTimelineEntry.bind(null, campaignId);

  return (
    <form
      ref={formRef}
      action={async (fd) => {
        setError("");
        const result = await action(fd);
        if (result?.error) {
          setError(result.error);
          return;
        }
        formRef.current?.reset();
      }}
      className="space-y-3"
    >
      <label className="block text-xs font-bold text-sand-500">
        <span className="mb-1.5 block">Tahap</span>
        <Select name="milestoneCode" defaultValue="" required className="min-h-11 w-full text-sm font-medium text-sand-800">
          <option value="" disabled>Pilih tahap</option>
          {Object.entries(MILESTONE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </label>
      <Input
        name="judulUpdate"
        placeholder="Judul, misalnya Produksi dimulai"
        required
      />
      <Textarea
        name="catatan"
        rows={2}
        placeholder="Catatan (opsional), misalnya alasan keterlambatan"
      />
      <label className="flex items-start gap-2 text-sm text-sand-700">
        <input name="isBuyerVisible" type="checkbox" className="mt-1" />
        <span><strong>Tampilkan ke Buyer</strong><br /><span className="text-xs text-sand-500">Tanpa centang ini, kabar hanya terlihat oleh Anda.</span></span>
      </label>
      {error && <p className="text-sm font-semibold text-rose-700" role="alert">{error}</p>}
      <div>
        <Button type="submit" className="w-full">Tambah kabar</Button>
      </div>
    </form>
  );
}
