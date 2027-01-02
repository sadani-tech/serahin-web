"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Card,
  DeleteIconButton,
  EmptyState,
  LinkButton,
} from "@/components/ui";
import { CampaignBadge } from "@/components/badges";
import { formatRupiah, formatTanggal, toNumber } from "@/lib/format";
import { deletePreorder } from "@/app/(app)/pre-orders/actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import { useSort } from "@/hooks/useSort";
import { DataTable } from "@/components/page";
import { QuotaBar } from "@/components/QuotaBar";

export type CampaignStatus =
  "DRAFT" | "OPEN" | "CLOSED" | "PRODUKSI" | "SIAP_KIRIM" | "SELESAI";

export type CampaignRow = {
  id: string;
  namaProduk: string;
  status: CampaignStatus;
  tanggalTutup: string | null;
  kuotaTotal: number;
  terisi: number;
  variants: { harga: string }[];
  _count: { orders: number };
  needsProducts?: boolean;
  needsBankAccount?: boolean;
};

function rentangHarga(variants: { harga: string }[]): string {
  if (variants.length === 0) return "-";
  const hargas = variants.map((v) => toNumber(v.harga));
  const min = Math.min(...hargas);
  const max = Math.max(...hargas);
  return min === max
    ? formatRupiah(min)
    : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

export default function PreorderTable({
  campaigns,
  filtered = false,
}: {
  campaigns: CampaignRow[];
  /** Daftar sedang difilter: hasil kosong bukan berarti belum ada Batch PO. */
  filtered?: boolean;
}) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { confirm } = useConfirm();
  const toast = useToast();
  const { startLoading, stopLoading } = useNavLoading();
  const { sorted, sortKey, direction, toggle: toggleSort } = useSort(campaigns, (c, key) => {
    switch (key) {
      case "produk": return c.namaProduk;
      case "status": return c.status;
      case "harga": return c.variants.length ? Math.min(...c.variants.map((v) => toNumber(v.harga))) : null;
      case "kuota": return c.kuotaTotal ? Math.round((c.terisi / c.kuotaTotal) * 100) : 0;
      case "pesanan": return c._count.orders;
      case "tutup": return c.tanggalTutup;
      default: return null;
    }
  });
  async function handleDelete(id: string, namaProduk: string) {
    const ok = await confirm({
      title: `Hapus Batch PO "${namaProduk}"?`,
      description:
        "Seluruh varian dan pesanan di dalamnya ikut terhapus. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus Batch PO",
    });
    if (!ok) return;
    setDeletingId(id);
    startLoading();
    try {
      const { error } = await deletePreorder(id);
      if (error) toast.error(error, { title: "Gagal menghapus Batch PO" });
      else toast.success(`Batch PO "${namaProduk}" berhasil dihapus.`);
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba lagi.", {
        title: "Gagal menghapus Batch PO",
      });
    } finally {
      setDeletingId(null);
      stopLoading();
    }
  }

  return (
    <Card>
      {campaigns.length === 0 ? (
        filtered
          ? <EmptyState title="Tidak ada Batch PO yang cocok" description="Ubah kata kunci atau hapus filter." />
          : <EmptyState title="Belum ada Batch PO" description="Mulai dengan membuat Batch PO pertama Anda." action={<LinkButton href="/pre-orders/baru">+ Buat Batch PO</LinkButton>} />
      ) : (
        <DataTable
          rows={sorted}
          rowKey={(c) => c.id}
          sort={{ active: sortKey, direction, onSort: toggleSort }}
          flagged={(c) => !!c.needsProducts || !!c.needsBankAccount}
          columns={[
            { key: "produk", header: "Batch PO", sortKey: "produk", mobile: "title", className: "min-w-56", cell: (c) => (
              <>
                <Link href={`/pre-orders/${c.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{c.namaProduk}</Link>
                <p className="text-xs text-sand-500">{rentangHarga(c.variants)}</p>
                {c.needsProducts && <Link href={`/pre-orders/${c.id}?tab=produk`} className="mt-1 block text-xs font-bold text-accent-700 hover:underline">Tambah Produk dulu sebelum dibuka</Link>}
                {c.needsBankAccount && <Link href="/rekening" className="mt-1 block text-xs font-bold text-accent-700 hover:underline">Atur rekening utama</Link>}
              </>
            ) },
            { key: "status", header: "Status", sortKey: "status", mobile: "aside", cell: (c) => <CampaignBadge status={c.status} /> },
            { key: "kuota", header: "Kuota terisi", sortKey: "kuota", className: "min-w-36", cell: (c) => <QuotaBar filled={c.terisi} quota={c.kuotaTotal} /> },
            { key: "pesanan", header: "Pesanan", sortKey: "pesanan", align: "right", mobile: "none", cell: (c) => c._count.orders },
            { key: "tutup", header: "Tutup PO", sortKey: "tutup", className: "whitespace-nowrap", cell: (c) => formatTanggal(c.tanggalTutup) },
            { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (c) => <DeleteIconButton onClick={() => handleDelete(c.id, c.namaProduk)} loading={deletingId === c.id} title={`Hapus Batch PO ${c.namaProduk}`} /> },
          ]}
        />
      )}
    </Card>
  );
}
