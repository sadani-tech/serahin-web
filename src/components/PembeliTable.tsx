"use client";

import { useState } from "react";
import { DataTable } from "@/components/page";
import { PembeliHistoryModal } from "@/components/PembeliHistoryModal";
import { formatRupiah, formatTanggal } from "@/lib/format";

// Satu baris per akun Buyer (v2.3.9 FR-42.3), bukan per pesanan.
export type PembeliRow = {
  id: string;
  namaPembeli: string;
  email: string | null;
  phone: string | null;
  kontak: string;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalPurchase: number;
  lastTransactionAt: string | null;
};

export default function PembeliTable({ rows }: { rows: PembeliRow[] }) {
  const [historyId, setHistoryId] = useState<string | null>(null);
  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(buyer) => buyer.id}
        columns={[
          { key: "nama", header: "Pembeli", mobile: "title", cell: (buyer) => <><button type="button" onClick={() => setHistoryId(buyer.id)} className="text-left font-bold text-sand-900 hover:text-brand-700 hover:underline">{buyer.namaPembeli}</button><p className="text-xs text-sand-500">{[buyer.phone, buyer.email].filter(Boolean).join(" · ") || "Belum ada kontak"}</p></> },
          { key: "pesanan", header: "Pesanan", align: "right", cell: (buyer) => buyer.orderCount },
          { key: "total", header: "Total belanja", align: "right", mobile: "aside", mobileCell: (buyer) => <b className="tabular-nums text-sand-900">{formatRupiah(buyer.totalPurchase)}</b>, cell: (buyer) => <b className="text-sand-900">{formatRupiah(buyer.totalPurchase)}</b> },
          { key: "terakhir", header: "Transaksi terakhir", className: "whitespace-nowrap", cell: (buyer) => buyer.lastTransactionAt ? formatTanggal(buyer.lastTransactionAt) : "—" },
          { key: "aksi", header: "Riwayat", align: "right", mobile: "actions", cell: (buyer) => <button type="button" onClick={() => setHistoryId(buyer.id)} className="min-h-9 rounded-full border border-sand-300 px-3.5 text-xs font-bold text-sand-700 transition hover:border-brand-400 hover:text-brand-700">Lihat riwayat</button> },
        ]}
      />
      {historyId && <PembeliHistoryModal buyerId={historyId} onClose={() => setHistoryId(null)} />}
    </>
  );
}
