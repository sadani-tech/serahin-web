import { api } from "@/lib/api";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { DataTable, PageHeader } from "@/components/page";
import { formatWaktu } from "@/lib/format";
import { getSession } from "@/lib/session";
import { ExportPanel, type ExportKind } from "./ExportPanel";

export const dynamic = "force-dynamic";

type AuditRow = {
  id: string;
  jenis: string;
  jumlahBaris: number;
  format: string;
  keterangan: string | null;
  createdAt: string;
  createdBy: { name: string | null; email: string };
};

const JENIS_LABEL: Record<string, string> = {
  kontak: "Kontak pembeli",
  pesanan: "Pesanan",
  keuangan: "Pembayaran",
  "rekap-vendor": "Rekap vendor",
};
const KINDS: ExportKind[] = ["pesanan", "keuangan", "kontak"];

export default async function ExportPage({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  const [campaigns, audits] = await Promise.all([
    api.listAll<{ id: string; namaProduk: string }>("/pre-orders"),
    session?.role === "ADMIN" ? api.get<AuditRow[]>("/export/audits") : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Ekspor data" description="Unduh pesanan, pembayaran, atau kontak pembeli ke Excel." />
      <ExportPanel campaigns={campaigns} initialKind={KINDS.find((kind) => kind === sp.jenis) ?? "pesanan"} />
      {session?.role === "ADMIN" && (
        <Card>
          <CardHeader title="Riwayat unduhan" subtitle="Siapa mengunduh data apa, dari semua Seller." />
          {audits.length === 0 ? <EmptyState title="Belum ada unduhan" /> : (
            <DataTable
              rows={audits}
              rowKey={(audit) => audit.id}
              columns={[
                { key: "oleh", header: "Diunduh oleh", mobile: "title", cell: (audit) => <><b className="text-sand-900">{audit.createdBy.name ?? audit.createdBy.email}</b><p className="text-xs text-sand-500">{formatWaktu(audit.createdAt)}</p></> },
                { key: "jenis", header: "Data", cell: (audit) => `${JENIS_LABEL[audit.jenis] ?? audit.jenis} (${audit.format.toUpperCase()})` },
                { key: "jumlah", header: "Baris", align: "right", cell: (audit) => audit.jumlahBaris.toLocaleString("id-ID") },
                { key: "filter", header: "Filter", cell: (audit) => audit.keterangan ?? "Semua data" },
              ]}
            />
          )}
        </Card>
      )}
    </div>
  );
}
