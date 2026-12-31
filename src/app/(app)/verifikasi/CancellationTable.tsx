"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ToastFeedback, useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ConfirmDialog";
import { decideCancellation } from "./actions";

export type CancellationRow = {
  id: string;
  namaPembeli: string;
  kontak: string;
  campaign: { namaProduk: string };
  cancellationRequestStatus: "REQUESTED" | "APPROVED" | "REJECTED";
  cancellationRequestedAt: string | null;
  alasanBatal: string | null;
  cancellationDecisionReason: string | null;
  refundStatus: "NOT_REQUIRED" | "PENDING" | "COMPLETED" | null;
  refundAmount: string | null;
  refundNote: string | null;
  refundCompletedAt: string | null;
  billing: { dibayar: number };
};

const STATUS_LABEL: Record<CancellationRow["cancellationRequestStatus"], string> = {
  REQUESTED: "Menunggu keputusan",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};
const STATUS_BADGE: Record<CancellationRow["cancellationRequestStatus"], string> = {
  REQUESTED: "bg-sun-200 text-accent-700",
  APPROVED: "bg-brand-100 text-brand-800",
  REJECTED: "bg-sand-100 text-sand-600",
};

/** Refund lama yang ditandai selesai tanpa nominal juga perlu dilengkapi. */
const needsRefund = (row: CancellationRow) =>
  row.cancellationRequestStatus === "APPROVED" && (row.refundStatus === "PENDING" || (row.refundStatus === "COMPLETED" && row.refundAmount === null));

export function CancellationTable({ rows }: { rows: CancellationRow[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const toast = useToast();
  const router = useRouter();
  const { confirm, prompt } = useConfirm();

  async function approve(row: CancellationRow) {
    const ok = await confirm({
      title: `Setujui pembatalan pesanan ${row.namaPembeli}?`,
      description: <div className="space-y-3 text-left"><p className="text-sm text-sand-600">{row.campaign.namaProduk} · {row.namaPembeli}</p><div className="rounded-xl bg-sand-50 p-3"><p className="text-xs font-bold text-sand-500">Alasan Buyer</p><p className="mt-1 text-sm text-sand-900">{row.alasanBatal || "Tidak ada alasan"}</p></div>{row.billing.dibayar > 0 && <p className="text-sm font-bold text-accent-700">Dana sudah diterima: {formatRupiah(row.billing.dibayar)}. Refund perlu ditangani setelah persetujuan.</p>}</div>,
      confirmLabel: "Setujui",
      variant: "primary",
    });
    if (!ok) return;
    setError("");
    setBusyId(row.id);
    const result = await decideCancellation(row.id, "APPROVE");
    setBusyId(null);
    if (result.error) return setError(result.error);
    toast.success("Pembatalan disetujui.");
    router.refresh();
  }

  async function reject(row: CancellationRow) {
    const alasan = await prompt({
      title: "Tolak pengajuan pembatalan",
      description: <div className="space-y-2 text-left"><p className="text-sm text-sand-600">{row.namaPembeli} · {row.campaign.namaProduk}</p><p className="rounded-xl bg-sand-50 p-3 text-sm text-sand-800">Alasan Buyer: {row.alasanBatal || "Tidak ada alasan"}</p></div>,
      label: "Alasan menolak pengajuan pembatalan",
      confirmLabel: "Tolak",
    });
    if (!alasan) return;
    setError("");
    setBusyId(row.id);
    const result = await decideCancellation(row.id, "REJECT", alasan);
    setBusyId(null);
    if (result.error) return setError(result.error);
    toast.success("Pengajuan pembatalan ditolak.");
    router.refresh();
  }

  return (
    <div>
      {error && <div className="border-b border-sand-200 bg-sand-50 p-4"><ToastFeedback error={error} /></div>}
      <div className="divide-y divide-sand-100 md:hidden">{rows.map((row) => <article key={row.id} className="space-y-3 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><Link href={`/pesanan/${row.id}`} className="font-extrabold text-sand-900">{row.namaPembeli}</Link><p className="text-xs text-sand-500">{row.campaign.namaProduk}</p></div><span className={`rounded-full px-2 py-1 text-xs font-bold ${STATUS_BADGE[row.cancellationRequestStatus]}`}>{STATUS_LABEL[row.cancellationRequestStatus]}</span></div><div className="rounded-xl bg-sand-50 p-3 text-sm"><p className="text-xs font-bold text-sand-500">Alasan Buyer</p><p className="mt-1 text-sand-800">{row.alasanBatal || "Tidak ada alasan"}</p></div>{needsRefund(row) && <p className="text-sm font-bold text-accent-700">Refund menunggu · {formatRupiah(row.billing.dibayar)}</p>}<div className="flex flex-wrap gap-2">{row.cancellationRequestStatus === "REQUESTED" && <><button disabled={busyId === row.id} onClick={() => approve(row)} className="min-h-11 flex-1 rounded-full bg-brand-600 px-3 text-sm font-bold text-white">Setujui</button><button disabled={busyId === row.id} onClick={() => reject(row)} className="min-h-11 flex-1 rounded-full border border-rose-300 px-3 text-sm font-bold text-rose-700">Tolak</button></>}{needsRefund(row) && <Link href={`/pesanan/${row.id}#refund`} className="flex min-h-11 w-full items-center justify-center rounded-full bg-brand-600 px-3 text-sm font-bold text-white">Catat refund</Link>}</div></article>)}</div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] text-sm">
          <thead><tr className="border-b text-left text-xs text-sand-500">
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Buyer</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Batch PO</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Alasan Buyer</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Diajukan</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Status</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Refund</th>
            <th className="px-3 py-3 first:pl-4 last:pr-4 font-medium">Aksi</th>
          </tr></thead>
          <tbody className="divide-y divide-sand-100">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-sand-50">
                <td className="px-3 py-3 first:pl-4 last:pr-4"><Link href={`/pesanan/${row.id}`} className="font-bold text-sand-900 hover:underline">{row.namaPembeli}</Link><div className="text-xs text-sand-500">{row.kontak}</div></td>
                <td className="px-3 py-3 first:pl-4 last:pr-4">{row.campaign.namaProduk}</td>
                <td className="px-3 py-3 first:pl-4 last:pr-4 text-sand-700">
                  {row.alasanBatal}
                  {row.cancellationRequestStatus === "REJECTED" && row.cancellationDecisionReason && (
                    <p className="mt-1 text-xs font-semibold text-rose-700">Alasan tolak: {row.cancellationDecisionReason}</p>
                  )}
                </td>
                <td className="px-3 py-3 first:pl-4 last:pr-4 text-xs text-sand-600">{row.cancellationRequestedAt ? formatTanggal(row.cancellationRequestedAt) : "—"}</td>
                <td className="px-3 py-3 first:pl-4 last:pr-4"><span className={`rounded-full px-2 py-1 text-xs font-bold ${STATUS_BADGE[row.cancellationRequestStatus]}`}>{STATUS_LABEL[row.cancellationRequestStatus]}</span></td>
                <td className="px-3 py-3 first:pl-4 last:pr-4 text-xs">
                  {needsRefund(row) && <span className="text-accent-700">Menunggu refund · sudah dibayar {formatRupiah(row.billing.dibayar)}</span>}
                  {row.refundStatus === "COMPLETED" && row.refundAmount !== null && <span className="text-brand-700">{formatRupiah(row.refundAmount)} · {row.refundCompletedAt ? formatTanggal(row.refundCompletedAt) : ""}{row.refundNote ? ` — ${row.refundNote}` : ""}</span>}
                  {(row.refundStatus === "NOT_REQUIRED" || !row.refundStatus) && <span className="text-sand-400">—</span>}
                </td>
                <td className="px-3 py-3 first:pl-4 last:pr-4">
                  <div className="flex gap-2">
                    {row.cancellationRequestStatus === "REQUESTED" && (
                      <>
                        <button disabled={busyId === row.id} onClick={() => approve(row)} className="rounded-full bg-brand-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Setujui</button>
                        <button disabled={busyId === row.id} onClick={() => reject(row)} className="rounded-full border border-rose-300 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">Tolak</button>
                      </>
                    )}
                    {needsRefund(row) && (
                      <Link href={`/pesanan/${row.id}#refund`} className="rounded-full bg-brand-600 px-3 py-2 text-xs font-bold text-white">Catat refund</Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
