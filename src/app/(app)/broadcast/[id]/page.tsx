import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { formatTanggal } from "@/lib/format";
import { Card, EmptyState } from "@/components/ui";
import { DataTable, PageHeader, Pill, Stat, StatGrid } from "@/components/page";
import { Status } from "../BroadcastStatus";

export const dynamic = "force-dynamic";

type Recipient = {
  id: string;
  recipientName: string;
  recipientEmail: string;
  status: "PENDING" | "SENDING" | "SENT" | "FAILED" | "SKIPPED";
  attemptCount: number;
  sentAt: string | null;
  lastError: string | null;
};

type BroadcastDetail = {
  id: string;
  name: string;
  subject: string;
  purpose: string;
  status: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  createdAt: string;
  seller?: { businessName: string } | null;
  recipients: Recipient[];
};

const RECIPIENT_STATUS: Record<Recipient["status"], { label: string; tone: "default" | "info" | "good" | "danger" | "muted" }> = {
  PENDING: { label: "Menunggu", tone: "default" },
  SENDING: { label: "Sedang dikirim", tone: "info" },
  SENT: { label: "Terkirim", tone: "good" },
  FAILED: { label: "Gagal", tone: "danger" },
  SKIPPED: { label: "Dilewati", tone: "muted" },
};

export default async function BroadcastDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let broadcast: BroadcastDetail;
  try {
    broadcast = await api.get<BroadcastDetail>(`/broadcasts/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/broadcast", label: "Broadcast" }}
        title={broadcast.name}
        badge={<Status value={broadcast.status} />}
        description={<>{broadcast.seller?.businessName ?? "Serahin"} · {broadcast.subject} · dibuat {formatTanggal(broadcast.createdAt)}</>}
      />
      <StatGrid count={4}>
        <Stat label="Penerima" value={broadcast.recipientCount} />
        <Stat label="Terkirim" value={broadcast.sentCount} />
        <Stat label="Gagal" value={broadcast.failedCount} note={broadcast.failedCount > 0 ? "Alasannya ada di daftar bawah" : undefined} />
        <Stat label="Dilewati" value={broadcast.skippedCount} />
      </StatGrid>
      <Card>
        {broadcast.recipients.length === 0 ? <EmptyState title="Belum ada penerima" /> : (
          <DataTable
            rows={broadcast.recipients}
            rowKey={(r) => r.id}
            flagged={(r) => r.status === "FAILED"}
            columns={[
              { key: "nama", header: "Penerima", mobile: "title", cell: (r) => <><b className="text-sand-900">{r.recipientName}</b><p className="break-all text-xs text-sand-500">{r.recipientEmail}</p></> },
              { key: "status", header: "Status", mobile: "aside", cell: (r) => <Pill tone={RECIPIENT_STATUS[r.status].tone}>{RECIPIENT_STATUS[r.status].label}</Pill> },
              { key: "terkirim", header: "Waktu terkirim", cell: (r) => r.sentAt ? formatTanggal(r.sentAt) : "—" },
              { key: "ket", header: "Keterangan", cell: (r) => r.lastError ? <span className="text-xs text-rose-700">{r.lastError}{r.attemptCount > 1 ? ` (dicoba ${r.attemptCount} kali)` : ""}</span> : "—" },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
