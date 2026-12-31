import Link from "next/link";
import { api } from "@/lib/api";
import { PageHeader, Tabs } from "@/components/page";
import { Card } from "@/components/ui";
import { ImportUploadForm } from "./ImportUploadForm";

export const dynamic = "force-dynamic";

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const sp = await searchParams;
  const full = sp.jenis === "batch";
  const campaigns = full ? [] : await api.listAll<{ id: string; namaProduk: string }>("/pre-orders");

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="Impor data lama" description="Pindahkan catatan pesanan dari Excel ke Serahin sekaligus." />
      <Tabs label="Jenis impor" items={[
        { href: "/import", label: "Pesanan", active: !full },
        { href: "/import?jenis=batch", label: "Batch PO dan pesanannya", active: full },
        { href: "/import/riwayat", label: "Riwayat", active: false },
      ]} />
      <Card className="p-4 sm:p-6">
        <p className="mb-5 text-sm text-sand-600">{full ? "Pakai ini jika Batch PO lamanya belum ada di Serahin." : "Pakai ini jika Batch PO-nya sudah dibuat di Serahin."}</p>
        <ImportUploadForm key={full ? "batch" : "pesanan"} mode={full ? "KAMPANYE_PENUH" : "PESANAN"} campaigns={campaigns} />
      </Card>
      {!full && <p className="text-sm text-sand-500">Datanya hasil unduhan Google Form? Buka <Link href="/pre-orders" className="font-bold text-brand-700 hover:underline">Batch PO tujuan</Link>, lalu pilih Lainnya, Impor pesanan.</p>}
    </div>
  );
}
