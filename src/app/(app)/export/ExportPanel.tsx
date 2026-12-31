"use client";

import { useState } from "react";
import { DatePicker } from "@/components/DatePicker";
import { PageIcon } from "@/components/page";
import { Button, Card, Field, Select } from "@/components/ui";
import { ORDER_STATUS_LABEL, PAYMENT_VERIFICATION_LABEL } from "@/lib/domain";

type CampaignOption = { id: string; namaProduk: string };
export type ExportKind = "pesanan" | "keuangan" | "kontak";

const KINDS: { value: ExportKind; icon: "bag" | "wallet" | "users"; title: string; description: string }[] = [
  { value: "pesanan", icon: "bag", title: "Pesanan", description: "Isi pesanan, status, total, dan sisa tagihan." },
  { value: "keuangan", icon: "wallet", title: "Pembayaran", description: "Setiap pembayaran, atau ringkasannya dalam PDF." },
  { value: "kontak", icon: "users", title: "Kontak pembeli", description: "Nama dan kontak. Setiap unduhan dicatat." },
];
const CONTACT_COLUMNS = [["kampanye", "Batch PO"], ["status", "Status pesanan"], ["tanggal", "Tanggal pesan"]];
const box = "h-4 w-4 shrink-0 accent-brand-600";

export function ExportPanel({ campaigns, initialKind }: { campaigns: CampaignOption[]; initialKind: ExportKind }) {
  const [kind, setKind] = useState<ExportKind>(initialKind);
  const [selected, setSelected] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [verification, setVerification] = useState("");
  const [columns, setColumns] = useState<string[]>([]);
  const [format, setFormat] = useState("xlsx");
  const invalidRange = !!from && !!to && from > to;

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  function chooseKind(next: ExportKind) {
    setKind(next);
    // PDF hanya tersedia untuk ringkasan pembayaran.
    if (next !== "keuangan" && format === "pdf") setFormat("xlsx");
  }

  function download() {
    const params = new URLSearchParams();
    const values: Record<string, string> = {
      campaign: selected.join(","), from, to, format,
      ...(kind === "pesanan" ? { status } : {}),
      ...(kind === "keuangan" ? { verifikasi: verification } : {}),
      ...(kind === "kontak" ? { cols: columns.join(",") } : {}),
    };
    for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
    window.location.href = `/api/export/${kind}?${params}`;
  }

  return (
    <Card className="divide-y divide-sand-100">
      <section className="p-4 sm:p-5">
        <h2 className="mb-3 text-base font-extrabold text-sand-900">1. Pilih data</h2>
        <div role="radiogroup" aria-label="Data yang diunduh" className="grid gap-3 sm:grid-cols-3">
          {KINDS.map((item) => (
            <label key={item.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${kind === item.value ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-sand-200 hover:border-brand-300"}`}>
              <input type="radio" name="kind" value={item.value} checked={kind === item.value} onChange={() => chooseKind(item.value)} className="sr-only" />
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sun-100 text-sand-800"><PageIcon name={item.icon} /></span>
              <span><b className="block text-sm text-sand-900">{item.title}</b><span className="mt-0.5 block text-xs leading-5 text-sand-600">{item.description}</span></span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-4 p-4 sm:p-5">
        <div><h2 className="text-base font-extrabold text-sand-900">2. Batasi isinya</h2><p className="mt-0.5 text-sm text-sand-500">Boleh dilewati untuk mengunduh semuanya.</p></div>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <Field label="Dari tanggal"><DatePicker mode="date" aria-label="Dari tanggal" onChange={setFrom} /></Field>
          <Field label="Sampai tanggal" error={invalidRange ? "Harus sesudah tanggal awal." : undefined}><DatePicker mode="date" aria-label="Sampai tanggal" onChange={setTo} /></Field>
          {kind === "pesanan" && <Field label="Status pesanan"><Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option>{Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>}
          {kind === "keuangan" && <Field label="Status verifikasi"><Select value={verification} onChange={(e) => setVerification(e.target.value)}><option value="">Semua status</option>{Object.entries(PAYMENT_VERIFICATION_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>}
          {kind === "kontak" && <fieldset><legend className="mb-1.5 text-sm font-semibold text-sand-700">Kolom tambahan</legend><div className="space-y-2">{CONTACT_COLUMNS.map(([value, label]) => <label key={value} className="flex items-center gap-2 text-sm text-sand-700"><input type="checkbox" checked={columns.includes(value)} onChange={() => setColumns(toggle(columns, value))} className={box} />{label}</label>)}</div></fieldset>}
        </div>
        {campaigns.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-sand-700">Batch PO <span className="font-normal text-sand-500">({selected.length ? `${selected.length} dipilih` : "semua"})</span></legend>
            <div className="grid max-h-56 gap-x-4 overflow-y-auto rounded-xl border border-sand-200 p-2 sm:grid-cols-2">
              {campaigns.map((campaign) => (
                <label key={campaign.id} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-sand-800 hover:bg-sand-50">
                  <input type="checkbox" checked={selected.includes(campaign.id)} onChange={() => setSelected(toggle(selected, campaign.id))} className={box} />{campaign.namaProduk}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </section>

      <section className="flex flex-wrap items-end justify-between gap-4 p-4 sm:p-5">
        <div className="w-full sm:w-60">
          <Field label="Format file"><Select value={format} onChange={(e) => setFormat(e.target.value)}><option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV (.csv)</option>{kind === "keuangan" && <option value="pdf">PDF ringkasan</option>}</Select></Field>
        </div>
        <Button type="button" onClick={download} disabled={invalidRange} className="min-h-11 w-full sm:w-auto">Unduh {KINDS.find((item) => item.value === kind)?.title.toLowerCase()}</Button>
      </section>
    </Card>
  );
}
