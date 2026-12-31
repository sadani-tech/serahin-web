import { api } from "@/lib/api";
import { formatTanggal } from "@/lib/format";
import { SubmitButton } from "@/components/SubmitButton";
import { PageHeader, Pill, SectionTitle } from "@/components/page";
import { Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { updateDeletionRequest } from "./actions";

type DeletionStatus =
  | "DITERIMA"
  | "DIVERIFIKASI"
  | "DIPROSES"
  | "SELESAI"
  | "DITOLAK_DENGAN_ALASAN";

type DeletionRequest = {
  id: string;
  email: string | null;
  phone: string | null;
  orderReference: string | null;
  reason: string | null;
  internalNote: string | null;
  status: DeletionStatus;
  createdAt: string;
  resolvedAt: string | null;
};

const labels: Record<DeletionStatus, string> = {
  DITERIMA: "Diterima",
  DIVERIFIKASI: "Diverifikasi",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK_DENGAN_ALASAN: "Ditolak",
};

export const dynamic = "force-dynamic";

export default async function DataPrivacyAdminPage() {
  const response = await api.get<{
    data: DeletionRequest[];
    meta: { total: number };
  }>("/data-privacy/deletion-requests", { limit: 50 });

  const open = response.data.filter((request) => !CLOSED.includes(request.status));
  const closed = response.data.filter((request) => CLOSED.includes(request.status));

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="Privasi data" description="Permintaan penghapusan data dari pembeli." />
      {response.data.length === 0 && <Card><EmptyState title="Belum ada permintaan" /></Card>}
      {open.length > 0 && <SectionTitle title={`${open.length} perlu ditangani`} />}
      {open.map((request) => <RequestCard key={request.id} request={request} />)}
      {closed.length > 0 && <SectionTitle title="Sudah ditutup" />}
      {closed.map((request) => <RequestCard key={request.id} request={request} />)}
    </div>
  );
}

const CLOSED: DeletionStatus[] = ["SELESAI", "DITOLAK_DENGAN_ALASAN"];

function RequestCard({ request }: { request: DeletionRequest }) {
  const closed = CLOSED.includes(request.status);
  return (
    <Card className="overflow-visible p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-all font-bold text-sand-900">{request.email || request.phone || "Kontak tidak tersedia"}</p>
          <p className="mt-0.5 text-xs text-sand-500">{[request.email ? request.phone : null, `diajukan ${formatTanggal(request.createdAt)}`, request.orderReference ? `pesanan ${request.orderReference}` : null].filter(Boolean).join(" · ")}</p>
        </div>
        <Pill tone={request.status === "SELESAI" ? "good" : closed ? "muted" : "warn"}>{labels[request.status]}</Pill>
      </div>
      {request.reason && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-sand-700">{request.reason}</p>}
      <form action={updateDeletionRequest} className="mt-4 grid gap-3 border-t border-sand-100 pt-4 md:grid-cols-[14rem_1fr_auto] md:items-end">
        <input type="hidden" name="id" value={request.id} />
        <Field label="Status"><Select name="status" defaultValue={request.status}>{(Object.keys(labels) as DeletionStatus[]).map((status) => <option key={status} value={status}>{labels[status]}</option>)}</Select></Field>
        <Field label="Catatan internal"><Input name="internalNote" defaultValue={request.internalNote ?? ""} maxLength={1000} /></Field>
        <SubmitButton loadingText="Menyimpan…" className="min-h-11">Simpan</SubmitButton>
      </form>
    </Card>
  );
}
