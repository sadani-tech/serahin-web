"use client";

import { startTransition, useActionState, useState } from "react";
import { Button, Card, CardHeader, EmptyState, Field, FormError, Input, Select } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { useConfirm } from "@/components/ConfirmDialog";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { createAdjustment, deleteAdjustment, type AdjustmentState } from "./actions";

export type AdjustmentRow = { id: string; kampanye: string; kategori: string; label: string; jumlah: number; tanggal: string; alasan: string };

const KATEGORI: [string, string][] = [
  ["GATEWAY_FEE", "Biaya payment gateway"],
  ["SHIPPING_SUBSIDY", "Subsidi ongkir"],
  ["COMPENSATION", "Diskon atau kompensasi Buyer"],
  ["OTHER_COST", "Biaya lain"],
  ["OTHER_INCOME", "Pemasukan lain (menambah laba)"],
];

function AdjustmentForm({ campaigns, today, selected }: { campaigns: { id: string; namaProduk: string }[]; today: string; selected?: string }) {
  const [state, action, pending] = useActionState<AdjustmentState, FormData>(createAdjustment, undefined);
  return (
    <form
      // Kosongkan isian hanya setelah tersimpan; saat gagal isian tetap ada.
      key={state?.savedAt ?? 0}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4 p-5"
    >
      <FormError message={state?.error} />
      <div className="grid grid-cols-1 gap-4 [&>*]:min-w-0">
        <Field label="Batch PO" required>
          <Select name="campaignId" required defaultValue={selected ?? ""}>
            <option value="" disabled>Pilih Batch PO</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.namaProduk}</option>)}
          </Select>
        </Field>
        <Field label="Jenis" required>
          <Select name="kategori" required defaultValue="GATEWAY_FEE">
            {KATEGORI.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Field label="Jumlah (Rp)" required><CurrencyInput name="jumlah" required placeholder="0" /></Field>
        <Field label="Tanggal" required><Input name="tanggal" type="date" required defaultValue={today} /></Field>
      </div>
      <Field label="Keterangan" required>
        <Input name="alasan" required minLength={3} maxLength={500} placeholder="Mis. biaya QRIS Desember sesuai laporan GDC" />
      </Field>
      <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan catatan"}</Button></div>
    </form>
  );
}

export function Adjustments({ rows, campaigns, today, selected }: { rows: AdjustmentRow[]; campaigns: { id: string; namaProduk: string }[]; today: string; selected?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { confirm } = useConfirm();

  async function remove(row: AdjustmentRow) {
    const ok = await confirm({
      title: "Hapus catatan ini?",
      description: `${row.label} ${formatRupiah(row.jumlah)} pada ${row.kampanye}. Laba bersih akan dihitung ulang.`,
      confirmLabel: "Hapus",
    });
    if (!ok) return;
    setBusy(row.id);
    setError("");
    const result = await deleteAdjustment(row.id);
    setBusy(null);
    if (result.error) setError(result.error);
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Card>
        <CardHeader title="Catat biaya atau pemasukan" subtitle="Biaya gateway tidak terbaca otomatis. Salin nominalnya dari laporan GDC." />
        <AdjustmentForm campaigns={campaigns} today={today} selected={selected} />
      </Card>
      <Card>
        <CardHeader title="Yang sudah dicatat" subtitle="Sesuai Batch PO dan periode yang dipilih" />
        <FormError message={error} />
        {rows.length === 0 ? <EmptyState title="Belum ada catatan" description="Biaya dan pemasukan yang Anda simpan akan muncul di sini dan langsung mengubah laba bersih." /> : (
          <ul className="max-h-[36rem] divide-y divide-sand-100 overflow-y-auto">
            {rows.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-3 px-5 py-4 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-sand-900">{row.label}</p>
                  <p className="mt-0.5 break-words text-sand-700">{row.alasan}</p>
                  <p className="mt-0.5 text-xs text-sand-500">{row.kampanye} · {formatTanggal(row.tanggal)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-bold tabular-nums ${row.kategori === "OTHER_INCOME" ? "text-brand-700" : "text-rose-700"}`}>{row.kategori === "OTHER_INCOME" ? "+" : "−"} {formatRupiah(row.jumlah)}</p>
                  <button type="button" disabled={busy === row.id} onClick={() => remove(row)} className="mt-1 min-h-9 text-xs font-bold text-sand-500 hover:text-rose-700 disabled:opacity-50">Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
