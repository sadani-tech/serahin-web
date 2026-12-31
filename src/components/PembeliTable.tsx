"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { appointReseller } from "@/app/(app)/reseller/actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { DataTable, Pill } from "@/components/page";
import { PembeliHistoryModal } from "@/components/PembeliHistoryModal";
import { useToast } from "@/components/Toast";
import { formatRupiah, formatTanggal } from "@/lib/format";
import type { ResellerStatus } from "@/lib/reseller";

const ACTION = "inline-flex min-h-9 items-center whitespace-nowrap rounded-full border border-sand-300 px-3.5 text-xs font-bold text-sand-700 transition hover:border-brand-400 hover:text-brand-700 disabled:opacity-50";

// Satu baris per akun Buyer (v2.3.9 FR-42.3), bukan per pesanan.
export type PembeliRow = {
  id: string;
  namaPembeli: string;
  email: string | null;
  phone: string | null;
  kontak: string;
  isActive: boolean;
  /** Punya akun Buyer sendiri, jadi bisa ditunjuk menjadi reseller. */
  isRegistered: boolean;
  resellerStatus: ResellerStatus | null;
  createdAt: string;
  orderCount: number;
  totalPurchase: number;
  lastTransactionAt: string | null;
};

export default function PembeliTable({ rows }: { rows: PembeliRow[] }) {
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { confirm } = useConfirm();
  const toast = useToast();
  const router = useRouter();

  async function appoint(buyer: PembeliRow) {
    const ok = await confirm({ title: `Jadikan ${buyer.namaPembeli} reseller?`, description: "Pembeli ini mendapat harga reseller untuk pesanan barunya di toko Anda, dan diberi tahu lewat email.", confirmLabel: "Jadikan reseller", variant: "primary" });
    if (!ok) return;
    setBusyId(buyer.id);
    const { error } = await appointReseller({ buyerUserId: buyer.id });
    setBusyId(null);
    if (error) toast.error(error);
    else toast.success(`${buyer.namaPembeli} sekarang reseller toko Anda.`);
    router.refresh();
  }

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(buyer) => buyer.id}
        columns={[
          { key: "nama", header: "Pembeli", mobile: "title", cell: (buyer) => <><button type="button" onClick={() => setHistoryId(buyer.id)} className="text-left font-bold text-sand-900 hover:text-brand-700 hover:underline">{buyer.namaPembeli}</button>{buyer.resellerStatus === "ACTIVE" && <span className="ml-2"><Pill tone="good">Reseller</Pill></span>}<p className="text-xs text-sand-500">{[buyer.phone, buyer.email].filter(Boolean).join(" · ") || "Belum ada kontak"}</p></> },
          { key: "pesanan", header: "Pesanan", align: "right", cell: (buyer) => buyer.orderCount },
          { key: "total", header: "Total belanja", align: "right", mobile: "aside", mobileCell: (buyer) => <b className="tabular-nums text-sand-900">{formatRupiah(buyer.totalPurchase)}</b>, cell: (buyer) => <b className="text-sand-900">{formatRupiah(buyer.totalPurchase)}</b> },
          { key: "terakhir", header: "Transaksi terakhir", className: "whitespace-nowrap", cell: (buyer) => buyer.lastTransactionAt ? formatTanggal(buyer.lastTransactionAt) : "—" },
          { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (buyer) => (
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              {buyer.resellerStatus === "PENDING"
                ? <Link href="/reseller?tab=pengajuan" className={ACTION}>Tinjau pengajuan reseller</Link>
                : buyer.isRegistered && buyer.isActive && buyer.resellerStatus !== "ACTIVE" && <button type="button" disabled={busyId !== null} onClick={() => void appoint(buyer)} className={ACTION}>{busyId === buyer.id ? "Memproses…" : "Jadikan reseller"}</button>}
              <button type="button" onClick={() => setHistoryId(buyer.id)} className={ACTION}>Lihat riwayat</button>
            </div>
          ) },
        ]}
      />
      {historyId && <PembeliHistoryModal buyerId={historyId} onClose={() => setHistoryId(null)} />}
    </>
  );
}
