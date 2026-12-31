"use client";

import { useActionState, useMemo, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { DataTable } from "@/components/page";
import { Button, Card, FormError, Select } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { confirmLegacy, type LegacyConfirmState } from "../../../legacy-actions";

export type LegacyPreviewRow = {
  index: number;
  rawNamaNomor: string;
  rawPesananQty: string;
  rawBukti: string;
  nama: string;
  kontak: string;
  varianInput: string;
  variantId: string | null;
  jumlah: number;
  needsManualVarian: boolean;
  dataBelumLengkap: boolean;
};

export function LegacyPreview({
  draftId,
  rows,
  variants,
  dpNominal,
  defaultStatusLabel,
}: {
  draftId: string;
  rows: LegacyPreviewRow[];
  variants: { id: string; nama: string }[];
  dpNominal: number;
  defaultStatusLabel: string;
}) {
  const action = confirmLegacy.bind(null, draftId);
  const [state, formAction, pending] = useActionState<
    LegacyConfirmState,
    FormData
  >(action, undefined);
  useOverlayWhilePending(pending);

  const variantNama = useMemo(
    () => new Map(variants.map((v) => [v.id, v.nama])),
    [variants],
  );

  const manualRows = rows.filter((r) => r.needsManualVarian);
  const [resolusi, setResolusi] = useState<Record<number, string>>({});
  const semuaManualTerisi = manualRows.every((r) => resolusi[r.index]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <FormError message={state.error} />}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-white px-4 py-4 shadow-sm sm:px-5">
        <div className="text-sm text-sand-600">
          <p><b className="text-sand-900">{rows.length} baris</b> · DP {formatRupiah(dpNominal)} · status {defaultStatusLabel}</p>
          {!semuaManualTerisi && <p className="mt-0.5 text-accent-700">Pilih produk untuk {manualRows.filter((r) => !resolusi[r.index]).length} baris yang belum dikenali.</p>}
        </div>
        <Button type="submit" disabled={pending || !semuaManualTerisi}>{pending ? "Memproses…" : "Impor sekarang"}</Button>
      </div>
      <Card>
        <DataTable
          rows={rows}
          rowKey={(r) => String(r.index)}
          flagged={(r) => r.needsManualVarian}
          columns={[
            { key: "nama", header: "Pembeli", mobile: "title", cell: (r) => <><b className="text-sand-900">{r.nama || "Nama kosong"}</b><p className="text-xs text-sand-500">{r.kontak || "Kontak kosong"}</p></> },
            { key: "asli", header: "Tulisan asli", cell: (r) => <span className="text-xs text-sand-500">{r.rawNamaNomor || "—"}<br />{r.rawPesananQty || "—"}</span> },
            { key: "produk", header: "Produk", className: "min-w-52", cell: (r) => r.needsManualVarian ? (
              <Select name={`varian_${r.index}`} aria-label={`Produk untuk baris ${r.index + 1}`} value={resolusi[r.index] ?? ""} onChange={(e) => setResolusi((current) => ({ ...current, [r.index]: e.target.value }))}>
                <option value="">Pilih produk</option>
                {variants.map((v) => <option key={v.id} value={v.id}>{v.nama}</option>)}
                <option value="SKIP">Lewati baris ini</option>
              </Select>
            ) : variantNama.get(r.variantId ?? "") ?? r.varianInput },
            { key: "jumlah", header: "Jumlah", align: "right", cell: (r) => r.jumlah },
            { key: "bukti", header: "Bukti", cell: (r) => r.rawBukti ? <a href={r.rawBukti} target="_blank" rel="noreferrer" className="font-bold text-brand-700 hover:underline">Buka</a> : "—" },
          ]}
        />
      </Card>
    </form>
  );
}
