import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { CHECKOUT_GROUP_STATUS, COMMERCE_ORDER_STATUS } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { Notice, PageHeader, Pill } from "@/components/page";
import { Card } from "@/components/ui";
import { ProofViewerButton } from "@/components/ProofViewerButton";
import type { TransferAccount } from "@/components/TransferAccountList";
import { CheckoutGroupUploadForm } from "./CheckoutGroupUploadForm";

export const dynamic = "force-dynamic";

type CheckoutGroupDetail = {
  id: string;
  status: "AWAITING_PAYMENT" | "PENDING_VERIFICATION" | "PAID" | "REJECTED" | "CANCELLED";
  totalAmountTarget: number;
  paymentProofFile: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  orders: { orderId: string; publicToken: string; campaignTitle: string; status: string; allocatedAmount: number }[];
  manualTransfers: TransferAccount[];
};

export default async function CheckoutGroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let group: CheckoutGroupDetail;
  try {
    group = await api.get<CheckoutGroupDetail>(`/buyer/checkout-groups/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const status = CHECKOUT_GROUP_STATUS[group.status];
  const payable = group.status === "AWAITING_PAYMENT" || group.status === "REJECTED";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader back={{ href: "/account/checkout-groups", label: "Bayar sekaligus" }} title={`${group.orders.length} pesanan, satu transfer`} description={`Dibuat ${formatTanggal(group.createdAt)}`} badge={<Pill tone={status.tone}>{status.label}</Pill>} />

      {group.status === "REJECTED" && <Notice tone="danger">Bukti transfer ditolak{group.rejectionReason ? `: ${group.rejectionReason}` : "."} Kirim ulang bukti yang benar di bawah.</Notice>}
      {group.status === "PENDING_VERIFICATION" && <Notice>Seller sedang memeriksa bukti transfer Anda. {group.paymentProofFile && <ProofViewerButton url={group.paymentProofFile} className="font-bold text-brand-700 hover:text-brand-900" />}</Notice>}

      <div className={payable ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start" : ""}>
      <Card className={payable ? "lg:order-2" : ""}>
        <ul className="divide-y divide-sand-100">
          {group.orders.map((o) => (
            <li key={o.orderId}>
              <Link href={`/account/orders/${o.orderId}`} className="flex items-start justify-between gap-4 px-4 py-4 text-sm hover:bg-sand-50 sm:px-5">
                <span className="min-w-0"><span className="block break-words font-bold text-sand-900">{o.campaignTitle}</span><span className="mt-0.5 block text-sand-500">{COMMERCE_ORDER_STATUS[o.status] ?? o.status}</span></span>
                <strong className="shrink-0 tabular-nums text-sand-900">{formatRupiah(o.allocatedAmount)}</strong>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-3 border-t border-sand-200 bg-sand-50 px-4 py-4 sm:px-5">
          <p className="text-sm font-bold text-sand-900">{payable ? "Total transfer" : "Total"}</p>
          <p className="text-lg font-extrabold tabular-nums text-sand-900">{formatRupiah(group.totalAmountTarget)}</p>
        </div>
      </Card>

      {payable && <CheckoutGroupUploadForm checkoutGroupId={group.id} manualTransfers={group.manualTransfers} total={group.totalAmountTarget} />}
      </div>
      {group.status === "PAID" && <p className="text-sm text-sand-500">Pembayaran diterima{group.verifiedAt ? ` pada ${formatTanggal(group.verifiedAt)}` : ""}. Buka tiap pesanan untuk melihat pengirimannya.</p>}
    </main>
  );
}
