"use client";

import { useState } from "react";
import Link from "next/link";
import { DeleteIconButton } from "@/components/ui";
import { DataTable, PageIcon, Pill } from "@/components/page";
import { deleteProduk } from "@/app/(app)/produk/actions";
import { ProdukModal } from "@/app/(app)/produk/ProdukModal";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import type { ProdukRow } from "@/app/(app)/produk/page";

export default function ProdukTable({ produk }: { produk: ProdukRow[] }) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { confirm } = useConfirm();
  const toast = useToast();
  const { startLoading, stopLoading } = useNavLoading();

  async function handleDelete(id: string, nama: string) {
    const ok = await confirm({
      title: `Hapus produk "${nama}"?`,
      description: "Produk yang sudah pernah dipakai di Batch PO tidak bisa dihapus — nonaktifkan saja lewat Edit Produk.",
      confirmLabel: "Hapus produk",
    });
    if (!ok) return;
    setDeletingId(id);
    startLoading();
    try {
      const res = await deleteProduk(id);
      if (res?.error) {
        toast.error(res.error, { title: "Tidak bisa menghapus produk" });
      } else {
        toast.success(`Produk "${nama}" berhasil dihapus.`);
      }
    } catch {
      toast.error("Terjadi kesalahan. Silakan coba lagi.", { title: "Gagal menghapus produk" });
    } finally {
      setDeletingId(null);
      stopLoading();
    }
  }

  return (
    <DataTable
      rows={produk}
      rowKey={(p) => p.id}
      columns={[
        { key: "produk", header: "Produk", mobile: "title", cell: (p) => (
          <div className="flex items-center gap-3">
            {p.gambarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.gambarUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
            ) : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="box" /></span>}
            <div className="min-w-0">
              <Link href={`/produk/${p.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{p.nama}</Link>
              <p className="text-xs text-sand-500">{[p.kategori, p.sku && `SKU ${p.sku}`].filter(Boolean).join(" · ") || "Tanpa kategori"}</p>
            </div>
          </div>
        ) },
        { key: "dipakai", header: "Dipakai di", cell: (p) => p.jumlahBatchPO > 0 ? `${p.jumlahBatchPO} Batch PO` : <span className="text-sand-500">Belum dipakai</span> },
        { key: "status", header: "Status", mobile: "aside", cell: (p) => <Pill tone={p.isActive ? "good" : "muted"}>{p.isActive ? "Aktif" : "Nonaktif"}</Pill> },
        { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (p) => (
          <div className="flex items-center justify-end gap-1">
            <ProdukModal
              produkId={p.id}
              initial={{
                nama: p.nama,
                sku: p.sku ?? undefined,
                kategori: p.kategori ?? undefined,
                ukuran: p.ukuran ?? undefined,
                ukuranPilihan: p.ukuranPilihan,
                material: p.material ?? undefined,
                deskripsi: p.deskripsi ?? undefined,
                images: p.images,
                warna: p.warna,
                gambarWarna: p.gambarWarna,
              }}
            />
            <DeleteIconButton onClick={() => handleDelete(p.id, p.nama)} loading={deletingId === p.id} title={`Hapus produk ${p.nama}`} />
          </div>
        ) },
      ]}
    />
  );
}
