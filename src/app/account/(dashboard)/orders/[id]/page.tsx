import Link from "next/link";
import { api } from "@/lib/api";
import type { ChatStore } from "@/lib/chat";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { buyerProgress, buyerStep } from "@/lib/buyer-order";
import { ORDER_PAYMENT_LABEL, ORDER_PROGRESS_LABEL, orderPaymentTone, orderProgressTone } from "@/lib/domain";
import type { OrderProgressStatus } from "@/lib/types";
import { OrderProgress } from "@/components/buyer/OrderProgress";
import { canChat, ChatButtons } from "@/components/chat/ChatButtons";
import { CopyButton } from "@/components/CopyButton";
import { MobileActionBar } from "@/components/mobile/MobileActionBar";
import { Notice, PageHeader, PageIcon, Pill } from "@/components/page";
import { Card, CardHeader, LinkButton } from "@/components/ui";
import { CancelRequestForm } from "./CancelRequestForm";
import { ReviewForm } from "./ReviewForm";

const NOT_CANCELLABLE_STATUS = ["CANCELLED", "REJECTED", "COMPLETED", "SHIPPED"];

type BuyerOrder = {
  id: string; status: string; publicToken: string; createdAt: string;
  paymentStatus: "UNPAID" | "DOWN_PAYMENT" | "PAID";
  orderProgressStatus: string;
  cancellationRequestStatus: "REQUESTED" | "APPROVED" | "REJECTED" | null;
  cancellationRequestedAt: string | null;
  cancellationReason: string | null;
  cancellationDecisionReason: string | null;
  refundStatus: "NOT_REQUIRED" | "PENDING" | "COMPLETED" | null;
  refundNote: string | null;
  refundCompletedAt: string | null;
  salesEvent: { title: string; seller: ChatStore | null; timelineEntries: Array<{ id: string; title: string; notes: string | null; milestoneCode: string | null; createdAt: string }> };
  items: Array<{
    id: string; variantNameSnapshot: string; skuSnapshot: string | null; selectedColor: string | null; selectedSize: string | null; quantity: number; unitPrice: string;
    /** Foto varian yang dipesan; tanpa foto varian, foto produknya. */
    imageUrl: string | null;
    salesEventItem: {
      label: string | null;
      productVariant: { sku: string | null; size: string | null; description: string | null; colors: string[] };
    };
  }>;
  payments: Array<{ id: string; type: string; amount: string; verificationStatus: string; channel: string; gatewayStatus: string | null; rejectionReason: string | null; occurredAt: string }>;
  shopeeCredits: Array<{ id: string; submittedAmount: string; verifiedAmount: string | null; externalReference: string; status: string; rejectionReason: string | null; submittedAt: string }>;
  shipment: { method: string; status: string; trackingNumber: string | null; courier: string | null; address: string | null } | null;
  billing: { total: number; downPaymentRequired: number; downPaymentVerified: number; settlement: number; paid: number; pending: number; rejected: number; remaining: number };
  nextAction: string;
  rejectionReason: string | null;
  review: { id: string; rating: number | null; quote: string; status: "DRAFT" | "PUBLISHED"; nameAnonymized: boolean; createdAt: string } | null;
  checkoutGroupOrder: {
    checkoutGroupId: string;
    checkoutGroup: { orders: Array<{ orderId: string; order: { salesEvent: { title: string } } }> };
  } | null;
};

const PAYMENT_TYPE_LABEL: Record<string, string> = { DOWN_PAYMENT: "DP", SETTLEMENT: "Pelunasan", FULL_PAYMENT: "Bayar penuh" };
const PAYMENT_STATUS: Record<string, { label: string; tone: "good" | "warn" | "danger" | "muted" }> = {
  PENDING_VERIFICATION: { label: "Diperiksa Seller", tone: "warn" },
  VERIFIED: { label: "Diterima", tone: "good" },
  REJECTED: { label: "Ditolak", tone: "danger" },
  EXPIRED: { label: "Kedaluwarsa", tone: "muted" },
};
/** Tagihan QRIS/VA: yang belum dibayar menunggu Buyer, yang gagal dibuat bukan penolakan Seller. */
const GATEWAY_STATUS: typeof PAYMENT_STATUS = {
  "PENDING_VERIFICATION:PENDING": { label: "Belum dibayar", tone: "warn" },
  "REJECTED:FAILED": { label: "Tidak berhasil", tone: "muted" },
};
const SHIPMENT_METHOD_LABEL: Record<string, string> = { SHOPEE: "Lewat Shopee", COURIER: "Lewat ekspedisi" };
const SHIPMENT_STATUS_LABEL: Record<string, string> = { PENDING: "Belum dikirim", READY: "Siap dikirim", SHIPPED: "Dalam pengiriman", DELIVERED: "Sudah diterima" };

export default async function BuyerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await api.get<BuyerOrder>(`/buyer/orders/${id}`);
  const step = buyerStep(order);
  const { billing } = order;
  const closed = order.status === "CANCELLED" || order.status === "REJECTED";
  const hasPaid = order.payments.some((payment) => payment.verificationStatus === "VERIFIED");
  const canCancel =
    (!order.cancellationRequestStatus || order.cancellationRequestStatus === "REJECTED") &&
    !NOT_CANCELLABLE_STATUS.includes(order.status);
  const shopeePaid = order.shopeeCredits.filter((credit) => credit.status === "VERIFIED").reduce((sum, credit) => sum + Number(credit.verifiedAmount ?? credit.submittedAmount), 0);
  const payHref = `/portal/${order.publicToken}#bayar`;
  const group = order.checkoutGroupOrder;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        back={{ href: "/account", label: "Pesanan" }}
        title={order.salesEvent.title}
        description={`Dipesan ${formatTanggal(order.createdAt)}`}
        badge={closed ? <Pill tone={orderProgressTone(order.orderProgressStatus)}>{ORDER_PROGRESS_LABEL[order.orderProgressStatus as OrderProgressStatus]}</Pill> : <Pill tone={orderPaymentTone(order.paymentStatus)}>{ORDER_PAYMENT_LABEL[order.paymentStatus]}</Pill>}
        actions={hasPaid && <a href={`/api/buyer/orders/${id}/invoice`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-sm font-bold text-sand-700 ring-1 ring-inset ring-sand-300 hover:bg-sand-50">Unduh invoice</a>}
      />

      {order.cancellationRequestStatus === "REQUESTED" && <Notice tone="warn">Permintaan batal menunggu keputusan Seller{order.cancellationRequestedAt && `, dikirim ${formatTanggal(order.cancellationRequestedAt)}`}.</Notice>}
      {order.cancellationRequestStatus === "REJECTED" && <Notice tone="danger">Seller menolak permintaan batal{order.cancellationDecisionReason ? `: ${order.cancellationDecisionReason}` : "."}</Notice>}
      {order.cancellationRequestStatus === "APPROVED" && (
        <Notice tone={order.refundStatus === "PENDING" ? "warn" : "default"}>
          Pesanan dibatalkan.
          {order.refundStatus === "PENDING" && " Seller sedang mengembalikan uang Anda lewat transfer."}
          {order.refundStatus === "COMPLETED" && ` Uang sudah dikembalikan${order.refundCompletedAt ? ` pada ${formatTanggal(order.refundCompletedAt)}` : ""}.${order.refundNote ? ` Catatan: ${order.refundNote}` : ""}`}
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="min-w-0 space-y-5">
          {/* Di HP, tagihan yang harus dibayar sudah ada di bilah bawah. */}
          {step.kind !== "none" && !(step.kind === "pay" && !step.description) && (
            <Card className={`p-4 sm:p-5 ${step.tone === "danger" ? "!border-rose-200 !bg-rose-50" : ""}`}>
              <div className="flex items-start gap-3">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${step.tone === "danger" ? "bg-rose-100 text-rose-700" : step.tone === "warn" ? "bg-sun-200 text-sand-900" : "bg-brand-100 text-brand-700"}`}>
                  <PageIcon name={step.kind === "track" ? "truck" : step.kind === "wait" ? "clock" : step.tone === "danger" ? "alert" : "wallet"} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-sand-900">{step.title}</h2>
                  {step.description && <p className="mt-0.5 text-sm leading-6 text-sand-600">{step.description}</p>}
                  {step.kind === "track" && <a href="#pengiriman" className="mt-1 inline-block text-sm font-bold text-brand-700 hover:text-brand-900">Lihat nomor resi</a>}
                </div>
              </div>
            </Card>
          )}

          {!closed && (
            <Card className="p-4 sm:p-5"><OrderProgress status={buyerProgress(order)} /></Card>
          )}

          <Card>
            <CardHeader title="Produk" />
            <ul className="divide-y divide-sand-100">
              {order.items.map((item) => {
                const detail = [item.selectedColor, item.selectedSize ?? item.salesEventItem.productVariant.size].filter(Boolean).join(", ");
                return (
                  <li key={item.id} className="flex gap-3.5 px-4 py-4 sm:px-5">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-sand-100 object-cover" />
                    ) : (
                      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="bag" /></span>
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="break-words font-bold text-sand-900">{item.variantNameSnapshot}</p>
                      {detail && <p className="mt-0.5 text-sand-600">{detail}</p>}
                      <p className="mt-0.5 text-sand-500">{item.quantity} × {formatRupiah(Number(item.unitPrice))}</p>
                    </div>
                    <strong className="shrink-0 text-sm tabular-nums text-sand-900">{formatRupiah(Number(item.unitPrice) * item.quantity)}</strong>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card id="pengiriman" className="scroll-mt-6 lg:scroll-mt-24">
            <CardHeader title="Pengiriman" />
            <div className="space-y-3 px-4 py-4 text-sm sm:px-5">
              {order.shipment ? (
                <>
                  <p className="font-bold text-sand-900">{SHIPMENT_METHOD_LABEL[order.shipment.method] ?? order.shipment.method}<span className="font-normal text-sand-500"> · {SHIPMENT_STATUS_LABEL[order.shipment.status] ?? order.shipment.status}</span></p>
                  {order.shipment.trackingNumber && (
                    <div className="flex items-center gap-3 rounded-xl border border-sand-200 bg-cream-soft p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-sand-500">Nomor resi{order.shipment.courier && ` ${order.shipment.courier}`}</p>
                        <p className="break-all text-base font-extrabold tabular-nums text-sand-900">{order.shipment.trackingNumber}</p>
                      </div>
                      <CopyButton text={order.shipment.trackingNumber} />
                    </div>
                  )}
                  {order.shipment.address && <p className="whitespace-pre-wrap leading-6 text-sand-600">{order.shipment.address}</p>}
                </>
              ) : (
                <p className="text-sand-500">{billing.remaining > 0 ? "Cara pengiriman dipilih saat pelunasan." : "Belum dicatat Seller."}</p>
              )}
            </div>
          </Card>

          {order.salesEvent.timelineEntries.length > 0 && (
            <Card>
              <CardHeader title="Kabar dari Seller" />
              <ol className="space-y-4 px-4 py-4 sm:px-5">
                {[...order.salesEvent.timelineEntries].reverse().map((entry, index) => (
                  <li key={entry.id} className="flex gap-3 text-sm">
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${index === 0 ? "bg-brand-600" : "bg-sand-300"}`} />
                    <div className="min-w-0">
                      <p className="font-bold text-sand-900">{entry.title}</p>
                      <p className="text-xs text-sand-500">{formatTanggal(entry.createdAt)}</p>
                      {entry.notes && <p className="mt-1 whitespace-pre-wrap leading-6 text-sand-600">{entry.notes}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {order.status === "COMPLETED" && (
            <Card>
              <CardHeader title="Ulasan" subtitle={order.review ? (order.review.status === "PUBLISHED" ? "Sudah tampil di toko." : "Menunggu ditinjau sebelum tampil di toko.") : "Bantu pembeli lain mengenal toko ini."} />
              <div className="px-4 py-4 sm:px-5">
                {order.review ? (
                  <div className="text-sm text-sand-700">
                    <p aria-label={`${order.review.rating ?? 0} dari 5 bintang`} className="text-lg leading-6 text-sun-500">{"★".repeat(order.review.rating ?? 0)}<span className="text-sand-300">{"★".repeat(5 - (order.review.rating ?? 0))}</span></p>
                    <p className="mt-1 whitespace-pre-wrap leading-6">{order.review.quote}</p>
                  </div>
                ) : (
                  <ReviewForm orderId={order.id} />
                )}
              </div>
            </Card>
          )}
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-[5.5rem]">
          <Card>
            <CardHeader title="Pembayaran" />
            <dl className="space-y-2 px-4 py-4 text-sm sm:px-5">
              <Row label="Total pesanan" value={formatRupiah(billing.total)} />
              {billing.paid - shopeePaid > 0 && <Row label="Sudah dibayar" value={`−${formatRupiah(billing.paid - shopeePaid)}`} />}
              {shopeePaid > 0 && <Row label="Dibayar di Shopee" value={`−${formatRupiah(shopeePaid)}`} />}
              <div className="flex items-baseline justify-between gap-4 border-t border-sand-100 pt-3">
                <dt className="font-bold text-sand-900">Sisa tagihan</dt>
                <dd className="text-lg font-extrabold tabular-nums text-sand-900">{billing.remaining > 0 ? formatRupiah(billing.remaining) : "Lunas"}</dd>
              </div>
              {billing.pending > 0 && <p className="text-sand-500">{formatRupiah(billing.pending)} sedang diperiksa Seller.</p>}
              {step.kind === "pay" && step.amount < billing.remaining && <Row label={step.amountLabel} value={formatRupiah(step.amount)} />}
            </dl>
            {step.kind === "pay" && (
              <div className="hidden px-5 pb-5 lg:block">
                <LinkButton href={payHref} className="min-h-11 w-full">{step.cta} {formatRupiah(step.amount)}</LinkButton>
              </div>
            )}
            {(order.payments.length > 0 || order.shopeeCredits.length > 0) && (
              <ul className="divide-y divide-sand-100 border-t border-sand-100">
                {order.payments.map((payment) => {
                  const online = payment.channel === "GATEWAY" ? GATEWAY_STATUS[`${payment.verificationStatus}:${payment.gatewayStatus}`] : undefined;
                  const status = online ?? PAYMENT_STATUS[payment.verificationStatus] ?? { label: payment.verificationStatus, tone: "muted" as const };
                  return <PaymentRow key={payment.id} title={PAYMENT_TYPE_LABEL[payment.type] ?? "Pembayaran"} date={payment.occurredAt} amount={Number(payment.amount)} status={status} reason={payment.rejectionReason} />;
                })}
                {order.shopeeCredits.map((credit) => (
                  <PaymentRow key={credit.id} title="Shopee" date={credit.submittedAt} amount={Number(credit.verifiedAmount ?? credit.submittedAmount)} status={PAYMENT_STATUS[credit.status] ?? { label: credit.status, tone: "muted" }} reason={credit.rejectionReason} />
                ))}
              </ul>
            )}
            <Link href={`/portal/${order.publicToken}`} className="flex min-h-12 items-center justify-between gap-3 border-t border-sand-100 px-4 text-sm font-bold text-brand-700 hover:bg-sand-50 sm:px-5">
              Buka halaman pembayaran<PageIcon name="arrow" className="h-4 w-4" />
            </Link>
          </Card>

          {group && (
            <Card className="p-4 text-sm sm:p-5">
              <h2 className="font-extrabold text-sand-900">Dibayar dalam satu transfer</h2>
              <p className="mt-1 leading-6 text-sand-600">
                Bersama{" "}
                {group.checkoutGroup.orders.map((sibling, index) => (
                  <span key={sibling.orderId}>{index > 0 && ", "}<Link href={`/account/orders/${sibling.orderId}`} className="font-bold text-brand-700 hover:text-brand-900">{sibling.order.salesEvent.title}</Link></span>
                ))}
                .
              </p>
              <Link href={`/account/checkout-groups/${group.checkoutGroupId}`} className="mt-2 inline-block font-bold text-brand-700 hover:text-brand-900">Lihat pembayarannya</Link>
            </Card>
          )}
          {canChat(order.salesEvent.seller) && (
            <Card className="p-4 sm:p-5">
              <h2 className="font-extrabold text-sand-900">Ada pertanyaan soal pesanan ini?</h2>
              <p className="mt-0.5 text-sm text-sand-500">Hubungi {order.salesEvent.seller.businessName}.</p>
              <ChatButtons store={order.salesEvent.seller} topic={{ type: "order", id: order.id, name: order.salesEvent.title }} role="BUYER" className="mt-3" />
            </Card>
          )}
          {canCancel && <div className="text-center"><CancelRequestForm orderId={order.id} hasPaid={hasPaid} /></div>}
          {order.cancellationRequestStatus === "REQUESTED" && <p role="status" className="px-4 text-center text-sm text-sand-600">Permintaan batal sudah dikirim. Tunggu keputusan Seller.</p>}
        </aside>
      </div>

      {step.kind === "pay" && <MobileActionBar label={step.amountLabel} value={formatRupiah(step.amount)} action={step.cta ?? "Bayar"} href={payHref} />}
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-baseline justify-between gap-4"><dt className="text-sand-600">{label}</dt><dd className="font-bold tabular-nums text-sand-900">{value}</dd></div>;
}

function PaymentRow({ title, date, amount, status, reason }: { title: string; date: string; amount: number; status: { label: string; tone: "good" | "warn" | "danger" | "muted" }; reason: string | null }) {
  return (
    <li className="px-4 py-3 text-sm sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="font-bold text-sand-900">{title}</p><p className="text-xs text-sand-500">{formatTanggal(date)}</p></div>
        <div className="flex shrink-0 flex-col items-end gap-1"><strong className="tabular-nums text-sand-900">{formatRupiah(amount)}</strong><Pill tone={status.tone}>{status.label}</Pill></div>
      </div>
      {reason && <p className="mt-1 text-rose-700">Alasan: {reason}</p>}
    </li>
  );
}
