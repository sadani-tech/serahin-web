"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, DeleteIconButton, Select } from "@/components/ui";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ORDER_PAYMENT_LABEL, ORDER_PROGRESS_LABEL, ORDER_PROGRESS_OPTIONS, orderPaymentTone, orderProgressTone } from "@/lib/domain";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import { useSort } from "@/hooks/useSort";
import { DataTable, Pill } from "@/components/page";
import { bulkUpdateOrderProgress } from "@/app/(app)/pesanan/actions";
import type { OrderProgressStatus } from "@/lib/types";

export type OrderRow = {
  id: string;
  namaPembeli: string;
  kontak: string;
  varianLabel: string;
  totalQty: number;
  status: string;
  orderProgressStatus: OrderProgressStatus | "CANCELLED" | "REJECTED";
  paymentProgressStatus: "UNPAID" | "DOWN_PAYMENT" | "PAID";
  /** Pesanan memakai harga reseller. */
  hargaReseller: boolean;
  sisa: number;
  aktif: boolean;
  createdAt: string;
  shipment: { method: "SHOPEE" | "COURIER"; label: string; courier: string | null; trackingNumber: string | null } | null;
};

export function OrderBulkTable({
  campaignId,
  rows,
  onDelete,
}: {
  campaignId: string;
  rows: OrderRow[];
  /** Admin saja — diisi bila boleh hapus pesanan (v2.3.9 FR-42.7). */
  onDelete?: (orderId: string) => Promise<{ error?: string }>;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<OrderProgressStatus | "INHERIT" | "">("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { confirm } = useConfirm();
  const toast = useToast();
  const { startLoading, stopLoading } = useNavLoading();
  const router = useRouter();
  const headRef = useRef<HTMLInputElement>(null);

  async function handleDelete(order: OrderRow) {
    if (!onDelete) return;
    const ok = await confirm({
      title: "Hapus pesanan ini?",
      description: `Pesanan ${order.namaPembeli} akan dihapus. Pesanan tanpa histori pembayaran dihapus permanen; pesanan yang sudah ada pembayaran/pengiriman akan dibatalkan dan diarsipkan (bukan dihapus total).`,
      confirmLabel: "Ya, hapus",
      variant: "danger",
    });
    if (!ok) return;
    setDeletingId(order.id);
    const result = await onDelete(order.id);
    setDeletingId(null);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Pesanan dihapus.");
    router.refresh();
  }

  const { sorted, sortKey, direction, toggle: toggleSort } = useSort(rows, (row, key) => {
    switch (key) {
      case "pembeli": return row.namaPembeli;
      case "varian": return row.varianLabel;
      case "qty": return row.totalQty;
      case "status": return row.orderProgressStatus;
      case "pembayaran": return row.paymentProgressStatus;
      case "sisa": return row.sisa;
      default: return null;
    }
  });

  const allChecked = rows.length > 0 && selected.size === rows.length;
  const someChecked = selected.size > 0 && !allChecked;
  useEffect(() => {
    if (headRef.current) headRef.current.indeterminate = someChecked;
  }, [someChecked]);

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected((s) =>
      s.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)),
    );

  async function apply() {
    if (!target || selected.size === 0) return;
    const label = target === "INHERIT" ? "Ikuti tahap Batch PO" : ORDER_PROGRESS_LABEL[target];
    const ok = await confirm({
      title: `Ubah status ${selected.size} pesanan?`,
      description: `Status akan diubah menjadi "${label}". Pesanan yang dibatalkan/ditolak akan dilewati.`,
      confirmLabel: "Ubah status",
      variant: "primary",
    });
    if (!ok) return;

    setBusy(true);
    startLoading();
    let res: { updated?: number; error?: string };
    try {
      res = await bulkUpdateOrderProgress(campaignId, Array.from(selected), target === "INHERIT" ? null : target);
    } finally {
      stopLoading();
      setBusy(false);
    }

    if (res.error) {
      toast.error(res.error);
      return;
    }
    setSelected(new Set());
    setTarget("");
    router.refresh();
    toast.success(`${res.updated ?? 0} pesanan diubah menjadi "${label}".`, {
      title: "Status diperbarui",
    });
  }

  return (
    <div>
      <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b border-sand-100 px-4 py-2.5 sm:px-5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-sand-700">
          <input ref={headRef} type="checkbox" checked={allChecked} onChange={toggleAll} className="h-4 w-4 accent-brand-600" />
          {selected.size > 0 ? `${selected.size} dipilih` : "Pilih semua di halaman ini"}
        </label>
        {selected.size > 0 && (
          <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
            <Select value={target} aria-label="Status baru" onChange={(e) => setTarget(e.target.value as OrderProgressStatus | "INHERIT" | "")} className="h-10 w-56">
              <option value="">Ubah status menjadi…</option>
              <option value="INHERIT">Ikuti tahap Batch PO</option>
              {ORDER_PROGRESS_OPTIONS.map((s) => <option key={s} value={s}>{ORDER_PROGRESS_LABEL[s]}</option>)}
            </Select>
            <Button type="button" onClick={apply} disabled={!target || busy}>{busy ? "Memproses…" : "Terapkan"}</Button>
          </div>
        )}
      </div>
      <DataTable
        rows={sorted}
        rowKey={(o) => o.id}
        sort={{ active: sortKey, direction, onSort: toggleSort }}
        columns={[
          { key: "pembeli", header: "Pembeli", sortKey: "pembeli", mobile: "title", className: "min-w-52", cell: (o) => (
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} aria-label={`Pilih ${o.namaPembeli}`} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
              <div className="min-w-0"><Link href={`/pesanan/${o.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{o.namaPembeli}</Link><p className="text-xs text-sand-500">{o.kontak} · {formatTanggal(o.createdAt)}</p></div>
            </div>
          ) },
          { key: "varian", header: "Isi pesanan", sortKey: "varian", cell: (o) => <>{o.varianLabel}, {o.totalQty} unit{o.hargaReseller && <span className="block text-xs font-bold text-brand-700">Harga reseller</span>}</> },
          { key: "status", header: "Status pesanan", sortKey: "status", mobile: "aside", cell: (o) => <Pill tone={orderProgressTone(o.orderProgressStatus)}>{ORDER_PROGRESS_LABEL[o.orderProgressStatus] ?? o.orderProgressStatus}</Pill> },
          { key: "bayar", header: "Pembayaran", sortKey: "pembayaran", mobile: "aside", cell: (o) => <Pill tone={orderPaymentTone(o.paymentProgressStatus)}>{ORDER_PAYMENT_LABEL[o.paymentProgressStatus]}</Pill> },
          { key: "sisa", header: "Sisa tagihan", sortKey: "sisa", align: "right", cell: (o) => o.aktif && o.sisa > 0 ? <b className="text-sand-900">{formatRupiah(o.sisa)}</b> : <span className="text-sand-500">—</span> },
          { key: "kirim", header: "Pengiriman", cell: (o) => o.shipment ? <>{o.shipment.label}{(o.shipment.courier || o.shipment.trackingNumber) && <span className="block text-xs text-sand-500">{[o.shipment.courier, o.shipment.trackingNumber].filter(Boolean).join(" · ")}</span>}</> : <span className="text-sand-500">Belum dipilih</span> },
          ...(onDelete ? [{ key: "aksi", header: "Aksi", align: "right" as const, mobile: "actions" as const, cell: (o: OrderRow) => <DeleteIconButton title={`Hapus pesanan ${o.namaPembeli}`} loading={deletingId === o.id} disabled={deletingId !== null && deletingId !== o.id} onClick={() => handleDelete(o)} /> }] : []),
        ]}
      />
    </div>
  );
}
