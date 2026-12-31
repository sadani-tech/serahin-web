"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";
import { formatWaktu } from "@/lib/format";
import { IMPORT_MODE_LABEL, IMPORT_STATUS_LABEL } from "@/lib/import-labels";
import type { ImportMode, ImportStatus } from "@/lib/types";
import { RollbackButton } from "@/app/(app)/import/riwayat/RollbackButton";
import { DataTable, Pill } from "@/components/page";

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

interface Props {
  logs: ImportLogRow[];
}

const PAGE_SIZE = 20;

export default function ImportHistoryTable({ logs }: Props) {
  const [shown, setShown] = useState(PAGE_SIZE);
  return (
    <Card>
      {logs.length === 0 ? (
        <EmptyState title="Belum pernah impor" description="Impor yang Anda lakukan tercatat di sini." />
      ) : (
        <DataTable
          rows={logs.slice(0, shown)}
          rowKey={(log) => log.id}
          columns={[
            { key: "file", header: "File", mobile: "title", cell: (log) => <><b className="break-all text-sand-900">{log.namaFile}</b><p className="text-xs text-sand-500">{formatWaktu(log.createdAt)}</p></> },
            { key: "jenis", header: "Jenis", cell: (log) => IMPORT_MODE_LABEL[log.mode] },
            { key: "po", header: "Batch PO", cell: (log) => { const po = log.createdCampaigns[0] ?? log.targetCampaign; return po ? <Link href={`/pre-orders/${po.id}`} className="font-bold text-brand-700 hover:underline">{po.namaProduk}</Link> : "—"; } },
            { key: "hasil", header: "Hasil", cell: (log) => <>{log.jumlahSukses} masuk{log.jumlahDilewati > 0 && <span className="text-sand-500">, {log.jumlahDilewati} dilewati</span>}</> },
            { key: "status", header: "Status", mobile: "aside", cell: (log) => <Pill tone={log.status === "BERHASIL" ? "good" : "muted"}>{IMPORT_STATUS_LABEL[log.status]}</Pill> },
            { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (log) => log.status === "BERHASIL" ? <RollbackButton importLogId={log.id} /> : null },
          ]}
        />
      )}
      {logs.length > shown && <div className="border-t border-sand-100 p-3 text-center"><button type="button" onClick={() => setShown((n) => n + PAGE_SIZE)} className="min-h-10 rounded-full px-4 text-sm font-bold text-brand-700 hover:bg-brand-50">Tampilkan lebih banyak</button></div>}
    </Card>
  );
}
