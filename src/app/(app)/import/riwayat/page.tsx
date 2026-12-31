import { api } from "@/lib/api";
import ImportHistoryTable from "@/components/ImportHistoryTable";
import type { ImportMode, ImportStatus } from "@/lib/types";
import { DataTable, Notice, PageHeader, Tabs } from "@/components/page";
import { Card, CardHeader } from "@/components/ui";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type CampaignRef = { id: string; namaProduk: string };
type ImportLogRow = {
  id: string;
  mode: ImportMode;
  status: ImportStatus;
  namaFile: string;
  jumlahSukses: number;
  jumlahDilewati: number;
  createdAt: string;
  targetCampaign: CampaignRef | null;
  createdCampaigns: CampaignRef[];
};
type MigrationLogRow = {
  id: string;
  nama: string;
  jumlahKampanye: number;
  jumlahPesanan: number;
  jumlahGagal: number;
  gagalDetail: string | null;
  createdAt: string;
};

export default async function RiwayatImportPage({
  searchParams,
}: {
  searchParams: Promise<{ sukses?: string }>;
}) {
  const sp = await searchParams;
  const session = await getSession();

  const [logs, migrations] = await Promise.all([
    api.get<ImportLogRow[]>("/import/riwayat"),
    session?.role === "ADMIN"
      ? api.get<MigrationLogRow[]>("/import/riwayat-migrasi")
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title="Impor data lama" description="Setiap impor bisa dibatalkan dari sini." />
      <Tabs label="Jenis impor" items={[
        { href: "/import", label: "Pesanan", active: false },
        { href: "/import?jenis=batch", label: "Batch PO dan pesanannya", active: false },
        { href: "/import/riwayat", label: "Riwayat", active: true },
      ]} />
      {sp.sukses && <Notice>Data berhasil diimpor.</Notice>}
      <ImportHistoryTable logs={logs} />
      {session?.role === "ADMIN" && migrations.length > 0 && (
        <Card>
          <CardHeader title="Pemindahan data sistem" subtitle="Dijalankan otomatis saat struktur data Serahin berubah." />
          <DataTable
            rows={migrations}
            rowKey={(migration) => migration.id}
            columns={[
              { key: "nama", header: "Nama", mobile: "title", cell: (m) => <><b className="text-sand-900">{m.nama}</b>{m.gagalDetail && <p className="whitespace-pre-wrap text-xs text-sand-500">{m.gagalDetail}</p>}</> },
              { key: "po", header: "Batch PO", align: "right", cell: (m) => m.jumlahKampanye },
              { key: "pesanan", header: "Pesanan", align: "right", cell: (m) => m.jumlahPesanan },
              { key: "gagal", header: "Gagal", align: "right", cell: (m) => <span className={m.jumlahGagal ? "font-bold text-rose-700" : ""}>{m.jumlahGagal}</span> },
            ]}
          />
        </Card>
      )}
    </div>
  );
}
