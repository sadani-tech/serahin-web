"use client";

import Link from "next/link";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { useSort } from "@/hooks/useSort";
import { DataTable, Pill } from "@/components/page";
import { ORDER_PAYMENT_LABEL, ORDER_PROGRESS_LABEL, orderPaymentTone, orderProgressTone } from "@/lib/domain";
import type { OrderPaymentStatus, OrderProgressStatus } from "@/lib/types";

export type AllOrdersRow = {
  id: string;
  namaPembeli: string;
  kontak: string;
  status: string;
  orderProgressStatus: OrderProgressStatus | "CANCELLED" | "REJECTED";
  createdAt: string;
  campaign: { id: string; namaProduk: string };
  items: { namaVarian: string; jumlah: number }[];
  billing: { total: number; dibayar: number; sisa: number };
  paymentProgressStatus: string;
};

export function AllOrdersTable({ rows }: { rows: AllOrdersRow[] }) {
  const { sorted, sortKey, direction, toggle: toggleSort } = useSort(rows, (row, key) => {
    switch (key) {
      case "pembeli": return row.namaPembeli;
      case "batchPo": return row.campaign.namaProduk;
      case "status": return row.orderProgressStatus;
      case "tanggal": return row.createdAt;
      default: return null;
    }
  });

  return (
    <DataTable
      rows={sorted}
      rowKey={(row) => row.id}
      sort={{ active: sortKey, direction, onSort: toggleSort }}
      columns={[
        { key: "pembeli", header: "Pembeli", sortKey: "pembeli", mobile: "title", cell: (row) => <><Link href={`/pesanan/${row.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{row.namaPembeli}</Link><p className="text-xs text-sand-500">{row.kontak}</p></> },
        { key: "batchPo", header: "Batch PO dan isi", sortKey: "batchPo", className: "min-w-48", cell: (row) => <><Link href={`/pre-orders/${row.campaign.id}`} className="hover:text-brand-700 hover:underline">{row.campaign.namaProduk}</Link><p className="text-xs text-sand-500">{row.items.map((item) => `${item.namaVarian} × ${item.jumlah}`).join(", ")}</p></> },
        { key: "status", header: "Status pesanan", sortKey: "status", mobile: "aside", cell: (row) => <Pill tone={orderProgressTone(row.orderProgressStatus)}>{ORDER_PROGRESS_LABEL[row.orderProgressStatus] ?? row.orderProgressStatus}</Pill> },
        { key: "bayar", header: "Pembayaran", mobile: "aside", cell: (row) => <Pill tone={orderPaymentTone(row.paymentProgressStatus)}>{ORDER_PAYMENT_LABEL[row.paymentProgressStatus as OrderPaymentStatus] ?? row.paymentProgressStatus}</Pill> },
        { key: "tagihan", header: "Tagihan", align: "right", cell: (row) => <><p className="font-bold text-sand-900">{formatRupiah(row.billing.total)}</p>{row.billing.sisa > 0 && <p className="text-xs text-rose-700">Sisa {formatRupiah(row.billing.sisa)}</p>}</> },
        { key: "tanggal", header: "Tanggal", sortKey: "tanggal", mobile: "none", className: "whitespace-nowrap text-xs", cell: (row) => formatTanggal(row.createdAt) },
      ]}
    />
  );
}
