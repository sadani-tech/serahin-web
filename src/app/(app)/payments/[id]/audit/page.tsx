import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { GATEWAY_STATUS } from "@/lib/domain";
import { formatRupiah, formatWaktu } from "@/lib/format";
import { PageHeader, Pill, Stat, StatGrid } from "@/components/page";
import { Card, CardHeader, EmptyState } from "@/components/ui";

type Audit = {
  id: string; orderId: string; amount: string; attemptNumber: number; paymentServiceId: string | null; gatewayOrderId: string | null;
  gatewayProvider: string | null; gatewayReference: string | null; gatewayStatus: string | null; gatewayMethod: string | null;
  verificationStatus: string; expiresAt: string | null; paidAt: string | null; createdAt: string;
  notificationAudits: { id: string; signaturePresent: boolean; signatureValid: boolean; amountReceived: string | null; statusReceived: string | null; processingStatus: string; rejectionReason: string | null; correlationId: string; receivedAt: string }[];
};

const VERIFICATION: Record<string, string> = { PENDING_VERIFICATION: "Menunggu", VERIFIED: "Terverifikasi", REJECTED: "Ditolak" };
const PROCESSING: Record<string, string> = { RECEIVED: "Diterima", PROCESSED: "Diproses", REJECTED: "Ditolak", DUPLICATE: "Duplikat" };

export default async function PaymentAuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let payment: Audit;
  try {
    payment = await api.get<Audit>(`/admin/payments/${id}/audit`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const details: [string, string | null][] = [
    ["Penyedia", payment.gatewayProvider], ["Metode", payment.gatewayMethod],
    ["Dibuat", formatWaktu(payment.createdAt)], ["Kedaluwarsa", payment.expiresAt && formatWaktu(payment.expiresAt)],
    ["Nomor transaksi", payment.gatewayOrderId], ["Referensi penyedia", payment.gatewayReference], ["ID payment service", payment.paymentServiceId],
  ];

  return (
    <div className="space-y-5">
      <PageHeader back={{ href: `/pesanan/${payment.orderId}`, label: "Detail pesanan" }} title="Riwayat pembayaran otomatis" description={`Percobaan ke-${payment.attemptNumber} untuk pesanan ini.`} />
      <StatGrid count={4}>
        <Stat label="Nominal" value={formatRupiah(payment.amount)} icon="wallet" />
        <Stat label="Status penyedia" value={payment.gatewayStatus ? GATEWAY_STATUS[payment.gatewayStatus] ?? payment.gatewayStatus : "Belum ada"} icon="card" />
        <Stat label="Verifikasi" value={VERIFICATION[payment.verificationStatus] ?? payment.verificationStatus} icon="check" />
        <Stat label="Dibayar" value={payment.paidAt ? formatWaktu(payment.paidAt) : "Belum"} icon="clock" />
      </StatGrid>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Kabar dari penyedia" subtitle="Setiap pemberitahuan yang diterima Serahin untuk pembayaran ini." />
          {payment.notificationAudits.length === 0 ? <EmptyState title="Belum ada kabar" description="Biasanya masuk beberapa detik setelah Buyer membayar." /> : (
            <ul className="divide-y divide-sand-100">
              {payment.notificationAudits.map((audit) => (
                <li key={audit.id} className="px-4 py-3 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div><b className="text-sm text-sand-900">{audit.statusReceived ? GATEWAY_STATUS[audit.statusReceived] ?? audit.statusReceived : "Tanpa status"}{audit.amountReceived ? `, ${formatRupiah(audit.amountReceived)}` : ""}</b><p className="text-xs text-sand-500">{formatWaktu(audit.receivedAt)} · tanda tangan {audit.signaturePresent ? (audit.signatureValid ? "sah" : "tidak sah") : "tidak ada"}</p></div>
                    <Pill tone={audit.rejectionReason ? "danger" : "default"}>{PROCESSING[audit.processingStatus] ?? audit.processingStatus}</Pill>
                  </div>
                  {audit.rejectionReason && <p className="mt-1 text-sm text-rose-700">{audit.rejectionReason}</p>}
                  <p className="mt-1 break-all text-xs text-sand-400">Kode lacak {audit.correlationId}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-4 sm:p-5">
          <h2 className="mb-3 text-base font-extrabold text-sand-900">Rincian teknis</h2>
          <dl className="space-y-3 text-sm">{details.map(([label, value]) => <div key={label}><dt className="text-xs font-bold text-sand-500">{label}</dt><dd className="break-all text-sand-800">{value ?? "—"}</dd></div>)}</dl>
        </Card>
      </div>
    </div>
  );
}
