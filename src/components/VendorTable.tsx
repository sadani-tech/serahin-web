"use client"

import { useState } from "react";
import Link from "next/link";
import { DeleteIconButton } from "@/components/ui";
import { computeVendorStats, ratingStars } from "@/lib/vendor";
import { deleteVendor } from "@/app/(app)/vendor/actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import { useSort } from "@/hooks/useSort";
import { DataTable } from "@/components/page";

export type VendorRow = {
  id: string;
  nama: string;
  kontak: string | null;
  spesialisasi: string | null;
  _count: { campaigns: number };
  evaluations: {
    rating: number;
    ketepatanWaktu: "TEPAT_WAKTU" | "TELAT";
    jumlahHariTelat: number | null;
  }[];
};

interface Props {
  vendors: VendorRow[];
}

export default function VendorTable({ vendors }: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { confirm } = useConfirm();
  const toast = useToast();
  const { startLoading, stopLoading } = useNavLoading();

  const { sorted, sortKey, direction, toggle: toggleSort } = useSort(vendors, (v, key) => {
    const stats = computeVendorStats(v.evaluations);
    switch (key) {
      case "vendor": return v.nama;
      case "spesialisasi": return v.spesialisasi;
      case "batchPo": return v._count.campaigns;
      case "rating": return stats.avgRating;
      case "telat": return stats.jumlahTelat;
      default: return null;
    }
  });
  async function handleDelete(id: string, nama: string) {
    const ok = await confirm({
      title: `Hapus vendor "${nama}"?`,
      description:
        "Vendor tidak bisa dihapus jika masih punya Batch PO aktif.",
      confirmLabel: "Hapus vendor",
    });
    if (!ok) return;
    setDeletingId(id);
    startLoading();
    try {
      const res = await deleteVendor(id);
      if (res?.error) {
        toast.error(res.error, { title: "Tidak bisa menghapus vendor" });
      } else {
        toast.success(`Vendor "${nama}" berhasil dihapus.`);
      }
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba lagi.", {
        title: "Gagal menghapus vendor",
      });
    } finally {
      setDeletingId(null);
      stopLoading();
    }
  }

  return (
        <DataTable
          rows={sorted}
          rowKey={(v) => v.id}
          sort={{ active: sortKey, direction, onSort: toggleSort }}
          columns={[
            { key: "vendor", header: "Vendor", sortKey: "vendor", mobile: "title", cell: (v) => <><Link href={`/vendor/${v.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{v.nama}</Link>{v.kontak && <p className="text-xs text-sand-500">{v.kontak}</p>}</> },
            { key: "spesialisasi", header: "Spesialisasi", sortKey: "spesialisasi", cell: (v) => v.spesialisasi ?? "—" },
            { key: "batchPo", header: "Batch PO", sortKey: "batchPo", align: "right", cell: (v) => v._count.campaigns },
            { key: "rating", header: "Rating", sortKey: "rating", mobile: "aside", cell: (v) => v.evaluations.length ? <span className="whitespace-nowrap text-accent-600">{ratingStars(computeVendorStats(v.evaluations).avgRating)}</span> : <span className="text-xs text-sand-500">Belum dinilai</span> },
            { key: "telat", header: "Keterlambatan", sortKey: "telat", cell: (v) => { const stats = computeVendorStats(v.evaluations); return stats.jumlahTelat > 0 ? <span className="font-bold text-rose-700">{stats.jumlahTelat}×, total {stats.totalHariTelat} hari</span> : <span className="text-sand-500">Tidak ada</span>; } },
            { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (v) => <DeleteIconButton onClick={() => handleDelete(v.id, v.nama)} loading={deletingId === v.id} title={`Hapus vendor ${v.nama}`} /> },
          ]}
        />
  );
}
