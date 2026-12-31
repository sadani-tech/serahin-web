"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmDialog";
import { DataTable, Pill } from "@/components/page";
import { PembeliHistoryModal } from "@/components/PembeliHistoryModal";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { formatRupiah, formatTanggal } from "@/lib/format";
import type { SellerReseller } from "@/lib/reseller";
import { appointReseller, approveReseller, endReseller, rejectReseller, type ActionResult } from "./actions";

function originOf(row: SellerReseller): { text: string; note?: string | null } {
  const date = formatTanggal(row.decidedAt ?? row.requestedAt);
  if (row.status === "PENDING") return { text: formatTanggal(row.requestedAt) };
  if (row.status === "ACTIVE") return { text: `Sejak ${date}`, note: row.requestedBy === "BUYER" ? "Mengajukan sendiri" : "Ditunjuk toko" };
  if (row.status === "ENDED") return { text: date, note: row.decidedBy === "BUYER" ? "Berhenti sendiri" : row.decisionReason ? `Diakhiri toko: ${row.decisionReason}` : "Diakhiri toko" };
  return { text: date, note: row.decisionReason ? `Alasan: ${row.decisionReason}` : null };
}

/** Satu tabel untuk daftar reseller dan pengajuan; tombolnya mengikuti status baris. */
export function ResellerTable({ rows }: { rows: SellerReseller[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const { confirm, prompt } = useConfirm();
  const toast = useToast();
  const router = useRouter();

  async function run(row: SellerReseller, action: () => Promise<ActionResult>, done: string) {
    setBusyId(row.id);
    const { error } = await action();
    setBusyId(null);
    if (error) toast.error(error);
    else toast.success(done);
    router.refresh();
  }

  async function approve(row: SellerReseller) {
    await run(row, () => approveReseller(row.id), `${row.buyer.name} sekarang reseller toko Anda.`);
  }

  async function reject(row: SellerReseller) {
    const reason = await prompt({ title: `Tolak pengajuan ${row.buyer.name}?`, description: "Pembeli bisa mengajukan lagi setelah 7 hari.", label: "Alasan (opsional, dikirim ke pembeli)", placeholder: "Contoh: Kuota reseller bulan ini sudah penuh.", multiline: true, required: false, confirmLabel: "Tolak pengajuan", variant: "danger" });
    if (reason !== null) await run(row, () => rejectReseller(row.id, reason), "Pengajuan ditolak.");
  }

  async function end(row: SellerReseller) {
    const reason = await prompt({ title: `Akhiri reseller ${row.buyer.name}?`, description: "Pesanan barunya memakai harga normal. Pesanan yang sudah dibuat tidak berubah.", label: "Alasan (opsional, dikirim ke pembeli)", placeholder: "Contoh: Kerja sama selesai.", multiline: true, required: false, confirmLabel: "Akhiri", variant: "danger" });
    if (reason !== null) await run(row, () => endReseller(row.id, reason), `${row.buyer.name} bukan lagi reseller.`);
  }

  async function restore(row: SellerReseller) {
    const ok = await confirm({ title: `Jadikan ${row.buyer.name} reseller lagi?`, description: "Harga reseller langsung berlaku untuk pesanan barunya.", confirmLabel: "Jadikan reseller", variant: "primary" });
    // Akun yang belum pernah memesan hanya bisa ditunjuk lewat emailnya.
    if (ok) await run(row, () => appointReseller(row.buyer.email ? { email: row.buyer.email } : { buyerUserId: row.buyer.id }), `${row.buyer.name} sekarang reseller toko Anda.`);
  }

  const pending = rows[0]?.status === "PENDING";
  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        columns={[
          { key: "nama", header: "Pembeli", mobile: "title", cell: (row) => (
            <>
              {row.orderCount > 0
                ? <button type="button" onClick={() => setHistoryId(row.buyer.id)} className="text-left font-bold text-sand-900 hover:text-brand-700 hover:underline">{row.buyer.name}</button>
                : <b className="text-sand-900">{row.buyer.name}</b>}
              <p className="break-words text-xs text-sand-500">{[row.buyer.phone, row.buyer.email].filter(Boolean).join(" · ") || "Belum ada kontak"}</p>
              {row.status === "PENDING" && row.message && <p className="mt-1.5 max-w-xl whitespace-pre-line break-words text-sm leading-6 text-sand-700">“{row.message}”</p>}
            </>
          ) },
          { key: "belanja", header: "Belanja di toko Anda", cell: (row) => row.orderCount ? <>{row.orderCount} pesanan<span className="block text-xs text-sand-500">{formatRupiah(row.totalPurchase)}</span></> : <span className="text-sand-500">Belum pernah</span> },
          { key: "tanggal", header: pending ? "Diajukan" : "Keterangan", cell: (row) => { const { text, note } = originOf(row); return <>{text}{note && <span className="block max-w-xs text-xs text-sand-500">{note}</span>}</>; } },
          ...(pending ? [] : [{ key: "status", header: "Status", mobile: "aside" as const, cell: (row: SellerReseller) => <Pill tone={row.status === "ACTIVE" ? "good" : "muted"}>{row.status === "ACTIVE" ? "Aktif" : row.status === "ENDED" ? "Berakhir" : "Ditolak"}</Pill> }]),
          { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (row) => (
            <div className="flex items-center justify-end gap-2">
              {row.status === "PENDING" ? (
                <>
                  <Button type="button" variant="secondary" disabled={busyId !== null} onClick={() => void reject(row)}>Tolak</Button>
                  <Button type="button" disabled={busyId !== null} onClick={() => void approve(row)}>{busyId === row.id ? "Memproses…" : "Setujui"}</Button>
                </>
              ) : row.status === "ACTIVE" ? (
                <Button type="button" variant="secondary" disabled={busyId !== null} onClick={() => void end(row)}>{busyId === row.id ? "Memproses…" : "Akhiri"}</Button>
              ) : (
                <Button type="button" variant="secondary" disabled={busyId !== null} onClick={() => void restore(row)}>{busyId === row.id ? "Memproses…" : "Jadikan reseller"}</Button>
              )}
            </div>
          ) },
        ]}
      />
      {historyId && <PembeliHistoryModal buyerId={historyId} onClose={() => setHistoryId(null)} />}
    </>
  );
}
