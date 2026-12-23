import Link from "next/link";
import { api } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { CancelRequestForm } from "./CancelRequestForm";
import { ReviewForm } from "./ReviewForm";
import { CopyButton } from "@/components/CopyButton";
import { MobileActionBar } from "@/components/mobile/MobileActionBar";

// v2.3.9 FR-42.2: status pembatalan — tidak ada permintaan aktif, menunggu
// keputusan Seller, disetujui (menunggu/selesai refund), atau ditolak.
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
  salesEvent: { title: string; timelineEntries: Array<{ id: string; title: string; notes: string | null; milestoneCode: string | null; createdAt: string }> };
  items: Array<{
    id: string; variantNameSnapshot: string; skuSnapshot: string | null; selectedColor: string | null; selectedSize: string | null; quantity: number; unitPrice: string;
    salesEventItem: {
      label: string | null;
      displayImages: string[];
      productVariant: { images: string[]; sku: string | null; size: string | null; description: string | null; colors: string[] };
    };
  }>;
  payments: Array<{ id: string; type: string; amount: string; verificationStatus: string; rejectionReason: string | null; occurredAt: string }>;
  shopeeCredits: Array<{ id: string; submittedAmount: string; verifiedAmount: string | null; externalReference: string; status: string; rejectionReason: string | null; submittedAt: string }>;
  shipment: { method: string; status: string; trackingNumber: string | null; courier: string | null; address: string | null } | null;
  billing: { total: number; downPaymentRequired: number; downPaymentVerified: number; settlement: number; paid: number; shopeeCheckoutPerUnit?: number; shopeeCheckoutTotal?: number; pending: number; rejected: number; remaining: number };
  nextAction: string;
  rejectionReason: string | null;
  review: { id: string; rating: number | null; quote: string; status: "DRAFT" | "PUBLISHED"; nameAnonymized: boolean; createdAt: string } | null;
  checkoutGroupOrder: {
    checkoutGroupId: string;
    checkoutGroup: { orders: Array<{ orderId: string; order: { salesEvent: { title: string } } }> };
  } | null;
};

const MILESTONE_LABEL: Record<string, string> = {
  OPEN: "Open", CLOSED: "Closed", PRODUCTION: "Produksi", SHIPMENT: "Shipment",
  PACKING: "Siap Kirim", DELIVERED: "Deliver", COMPLETED: "Selesai",
};

const ORDER_PROGRESS_LABEL: Record<string, string> = {
  OPEN: "Open", CLOSED: "Closed", PRODUCTION: "Produksi", SHIPMENT: "Shipment",
  PACKING: "Siap Kirim", DELIVERED: "Terkirim", COMPLETED: "Selesai",
  SUPPLIER_PROCESSING: "Diproses Supplier", INTERNATIONAL_TRANSIT: "Transit Internasional",
  ARRIVED_INDONESIA: "Tiba di Indonesia", QUALITY_CHECK: "Pemeriksaan Kualitas",
  READY_TO_SHIP: "Siap Dikirim", SHIPPED: "Dikirim", CANCELLED: "Dibatalkan", REJECTED: "Ditolak",
};
const PAYMENT_PROGRESS_LABEL: Record<string, string> = {
  UNPAID: "Belum Bayar", DOWN_PAYMENT: "DP Diterima", PAID: "Lunas",
};

const PAYMENT_TYPE_LABEL: Record<string, string> = { DOWN_PAYMENT: "DP", SETTLEMENT: "Pelunasan", FULL_PAYMENT: "Pembayaran lunas" };
const PAYMENT_STATUS_LABEL: Record<string, string> = { PENDING_VERIFICATION: "Menunggu verifikasi", VERIFIED: "Terverifikasi", REJECTED: "Ditolak", EXPIRED: "Kedaluwarsa" };
const SHIPMENT_METHOD_LABEL: Record<string, string> = { SHOPEE: "Shopee", COURIER: "Manual/Ekspedisi" };
const SHIPMENT_STATUS_LABEL: Record<string, string> = { PENDING: "Belum dikirim", READY: "Siap dikirim", SHIPPED: "Dalam pengiriman", DELIVERED: "Terkirim" };
const NEXT_ACTION_LABEL: Record<string, string> = {
  PAY_DOWN_PAYMENT: "Bayar DP",
  WAIT_VERIFICATION: "Menunggu verifikasi pembayaran",
  REUPLOAD_PAYMENT: "Unggah ulang bukti pembayaran",
  PAY_SETTLEMENT: "Bayar pelunasan",
  COMPLETE_SHIPPING: "Lengkapi pengiriman",
  TRACK_SHIPMENT: "Lacak pesanan",
  NONE: "Tidak ada tindakan",
};

export default async function BuyerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await api.get<BuyerOrder>(`/buyer/orders/${id}`);
  const adaPembayaranTerverifikasi = order.payments.some((p) => p.verificationStatus === "VERIFIED");
  const canCancel =
    (!order.cancellationRequestStatus || order.cancellationRequestStatus === "REJECTED") &&
    !NOT_CANCELLABLE_STATUS.includes(order.status);
  const payable = ["PAY_DOWN_PAYMENT", "REUPLOAD_PAYMENT", "PAY_SETTLEMENT"].includes(order.nextAction);
  const awaitingDownPayment = order.billing.downPaymentVerified < order.billing.downPaymentRequired;
  const amountDue = awaitingDownPayment
    ? order.billing.downPaymentRequired - order.billing.downPaymentVerified
    : order.billing.remaining;
  // Nomor resi hanya ada di halaman ini, bukan di portal pembayaran.
  const nextHref = order.nextAction === "TRACK_SHIPMENT" ? "#pengiriman" : `/portal/${order.publicToken}#bayar`;
  return <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
    <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-bold text-sand-500 hover:text-brand-700">← Pesanan</Link>
    <div className="mt-1 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">Pesanan</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-sand-900 sm:text-3xl">{order.salesEvent.title}</h1><p className="mt-1 text-sm text-sand-500">Dipesan {formatTanggal(order.createdAt)}</p></div>
        <div className="flex h-fit flex-wrap items-center gap-2">
          {adaPembayaranTerverifikasi && (
            <a href={`/api/buyer/orders/${id}/invoice`} target="_blank" rel="noreferrer" className="order-last inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-brand-300 px-4 text-xs font-bold text-brand-700 hover:bg-brand-50 sm:order-none sm:min-h-0 sm:px-3 sm:py-1">
              Unduh Invoice
            </a>
          )}
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <span className="rounded-full bg-sun-100 px-3 py-1 text-xs font-bold text-sun-900">Pembayaran: {PAYMENT_PROGRESS_LABEL[order.paymentStatus] ?? "Belum Bayar"}</span>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">Pesanan: {ORDER_PROGRESS_LABEL[order.orderProgressStatus] ?? order.orderProgressStatus}</span>
          </div>
        </div>
      </div>
      {order.checkoutGroupOrder && (
        <section className="mt-5 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-800">Bagian dari checkout gabungan</p>
          <p className="mt-1 text-sm text-brand-700">
            Pesanan ini dibayar bersama {order.checkoutGroupOrder.checkoutGroup.orders.length} Batch PO lain dari Seller yang sama dalam satu bukti transfer:{" "}
            {order.checkoutGroupOrder.checkoutGroup.orders.map((sibling, index) => (
              <span key={sibling.orderId}>
                {index > 0 && ", "}
                <Link href={`/account/orders/${sibling.orderId}`} className="font-bold underline">{sibling.order.salesEvent.title}</Link>
              </span>
            ))}
            .
          </p>
          <Link href={`/account/checkout-groups/${order.checkoutGroupOrder.checkoutGroupId}`} className="mt-2 inline-flex text-sm font-extrabold text-brand-800 underline">Lihat checkout gabungan →</Link>
        </section>
      )}

      <section className={`mt-5 rounded-2xl p-4 ${order.nextAction === "REUPLOAD_PAYMENT" ? "bg-rose-50 text-rose-900" : "bg-brand-50 text-brand-900"}`}>
        <p className="text-xs font-extrabold uppercase tracking-wider">Tindakan berikutnya</p>
        <p className="mt-1 text-lg font-extrabold">{NEXT_ACTION_LABEL[order.nextAction] ?? "Lihat status pesanan"}</p>
        {order.rejectionReason && <p className="mt-2 text-sm">Alasan: {order.rejectionReason}</p>}
        {!["WAIT_VERIFICATION", "NONE"].includes(order.nextAction) && <Link href={nextHref} className={`mt-3 min-h-11 items-center rounded-xl bg-brand-700 px-5 text-sm font-extrabold text-white ${payable ? "hidden lg:inline-flex" : "inline-flex"}`}>{order.nextAction === "TRACK_SHIPMENT" ? "Lihat nomor resi" : "Lanjutkan"}</Link>}
      </section>

      {(canCancel || order.cancellationRequestStatus) && <section className="mt-5 rounded-2xl border border-sand-200 p-4">
        <h2 className="font-extrabold text-sand-900">Pembatalan pesanan</h2>
        {order.cancellationRequestStatus === "REQUESTED" && (
          <p className="mt-2 text-sm text-amber-700">
            Pengajuan pembatalan sedang menunggu keputusan Seller
            {order.cancellationRequestedAt && ` (diajukan ${formatTanggal(order.cancellationRequestedAt)})`}.
          </p>
        )}
        {order.cancellationRequestStatus === "APPROVED" && (
          <p className="mt-2 text-sm text-emerald-700">
            Pembatalan disetujui.{" "}
            {order.refundStatus === "PENDING" && "Pengembalian dana sedang diproses manual oleh Seller."}
            {order.refundStatus === "COMPLETED" && `Dana sudah dikembalikan${order.refundCompletedAt ? ` pada ${formatTanggal(order.refundCompletedAt)}` : ""}${order.refundNote ? ` — ${order.refundNote}` : ""}.`}
          </p>
        )}
        {order.cancellationRequestStatus === "REJECTED" && (
          <div className="mt-2 text-sm text-rose-700">
            <p>Pengajuan pembatalan ditolak Seller{order.cancellationDecisionReason ? `: ${order.cancellationDecisionReason}` : "."}</p>
          </div>
        )}
        {canCancel && (
          <>
            <p className="mb-3 mt-1 text-sm text-sand-500">Pembatalan perlu persetujuan Seller.</p>
            <CancelRequestForm orderId={order.id} />
          </>
        )}
      </section>}

      {order.status === "COMPLETED" && (
        <section className="mt-5 rounded-2xl border border-sand-200 p-4">
          <h2 className="font-extrabold text-sand-900">Ulasan kamu</h2>
          {order.review ? (
            <div className="mt-2 text-sm text-sand-700">
              <p className="text-amber-500">{"★".repeat(order.review.rating ?? 0)}{"☆".repeat(5 - (order.review.rating ?? 0))}</p>
              <p className="mt-1 whitespace-pre-wrap">{order.review.quote}</p>
              <p className="mt-2 text-xs text-sand-500">
                {order.review.status === "PUBLISHED" ? "Sudah tampil publik." : "Menunggu ditinjau Seller sebelum tampil publik."}
              </p>
            </div>
          ) : (
            <div className="mt-3"><ReviewForm orderId={order.id} /></div>
          )}
        </section>
      )}

      <h2 className="mt-6 font-extrabold">Item</h2>
      <div className="mt-2 divide-y">{order.items.map((item) => {
        const image = item.salesEventItem.displayImages[0] ?? item.salesEventItem.productVariant.images[0] ?? null;
        const sku = item.skuSnapshot ?? item.salesEventItem.productVariant.sku;
        return <div key={item.id} className="flex gap-3 py-3 text-sm">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={item.variantNameSnapshot} className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-sand-200" />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-sand-100 text-xs text-sand-400">—</div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-sand-900">
                {item.variantNameSnapshot}
                {item.salesEventItem.label && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">{item.salesEventItem.label}</span>}
              </p>
              <strong className="shrink-0">{formatRupiah(Number(item.unitPrice) * item.quantity)}</strong>
            </div>
            <p className="mt-0.5 text-xs text-sand-500">
              {item.selectedColor && `Warna: ${item.selectedColor} · `}
              {item.selectedSize && `Ukuran: ${item.selectedSize} · `}
              {item.salesEventItem.productVariant.size && `Ukuran: ${item.salesEventItem.productVariant.size} · `}
              {sku && `SKU: ${sku} · `}
              {item.quantity} × {formatRupiah(Number(item.unitPrice))}
            </p>
            {item.salesEventItem.productVariant.description && (
              <p className="mt-1 whitespace-pre-wrap text-xs text-sand-500">{item.salesEventItem.productVariant.description}</p>
            )}
          </div>
        </div>;
      })}</div>
      <h2 className="mt-6 font-extrabold">Pembayaran</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Summary label="Total harga" value={order.billing.total} />
        <Summary label="DP wajib" value={order.billing.downPaymentRequired} />
        <Summary label="DP terverifikasi" value={order.billing.downPaymentVerified} />
        <Summary label="Pelunasan" value={order.billing.settlement} />
        <Summary label="Sudah dibayar" value={order.billing.paid} />
        <Summary label="Menunggu" value={order.billing.pending} />
        <Summary label="Ditolak" value={order.billing.rejected} />
        <Summary label="Sisa tagihan" value={order.billing.remaining} strong />
      </dl>
      {(order.billing.shopeeCheckoutTotal ?? 0) > 0 && <div className="mt-3 rounded-xl bg-orange-50 p-3 text-sm text-orange-950"><div className="flex flex-wrap justify-between gap-2"><span>Checkout Shopee ({formatRupiah(order.billing.shopeeCheckoutPerUnit ?? 0)} × jumlah barang)</span><strong>{formatRupiah(order.billing.shopeeCheckoutTotal ?? 0)}</strong></div><p className="mt-1 text-xs text-orange-800">Otomatis mengurangi sisa tagihan pelunasan.</p></div>}
      <div className="mt-3 space-y-2">{order.payments.length ? order.payments.map((payment) => <div key={payment.id} className="rounded-xl bg-cream-soft p-3 text-sm"><strong>{PAYMENT_TYPE_LABEL[payment.type] ?? "Pembayaran"}</strong> · {formatRupiah(Number(payment.amount))} · {PAYMENT_STATUS_LABEL[payment.verificationStatus] ?? "Diproses"}{payment.rejectionReason && <p className="mt-1 font-semibold text-rose-700">Alasan: {payment.rejectionReason}</p>}</div>) : <p className="text-sm text-sand-500">Belum ada pembayaran.</p>}</div>
      {order.shopeeCredits.length > 0 && <div className="mt-3 space-y-2"><p className="text-sm font-extrabold text-sand-800">Checkout Shopee</p>{order.shopeeCredits.map((credit) => <div key={credit.id} className="rounded-xl bg-orange-50 p-3 text-sm text-orange-950"><strong>{formatRupiah(Number(credit.verifiedAmount ?? credit.submittedAmount))}</strong> · transaksi {credit.externalReference} · {credit.status === "VERIFIED" ? "Terverifikasi" : credit.status === "REJECTED" ? "Ditolak" : "Menunggu verifikasi"}{credit.rejectionReason && <p className="mt-1 font-semibold text-rose-700">Alasan: {credit.rejectionReason}</p>}</div>)}</div>}
      <h2 id="pengiriman" className="mt-6 scroll-mt-6 font-extrabold">Pengiriman</h2>
      {order.shipment ? <div className="mt-2 rounded-xl bg-sand-50 p-3 text-sm text-sand-700"><p>{SHIPMENT_METHOD_LABEL[order.shipment.method] ?? "Pengiriman"} · {SHIPMENT_STATUS_LABEL[order.shipment.status] ?? "Diproses"}</p>{order.shipment.courier && <p>{order.shipment.courier}</p>}{order.shipment.trackingNumber && <div className="my-2 flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-inset ring-sand-200"><div className="min-w-0 flex-1"><p className="text-xs text-sand-500">Nomor resi</p><p className="break-all font-mono text-base font-bold text-sand-900">{order.shipment.trackingNumber}</p></div><CopyButton text={order.shipment.trackingNumber} className="min-h-11 shrink-0 px-4 font-bold" /></div>}{order.shipment.address && <p>{order.shipment.address}</p>}</div> : <p className="mt-2 text-sm text-sand-500">Metode pengiriman belum dipilih.</p>}
      <h2 className="mt-6 font-extrabold">Progres pesanan</h2>
      <ol className="mt-2 space-y-3">{order.salesEvent.timelineEntries.length ? order.salesEvent.timelineEntries.map((entry) => <li key={entry.id} className="border-l-2 border-brand-300 pl-3 text-sm"><strong>{entry.title}</strong>{entry.milestoneCode && <span className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-700">{MILESTONE_LABEL[entry.milestoneCode] ?? entry.milestoneCode}</span>}<p className="text-xs text-sand-500">{formatTanggal(entry.createdAt)}</p>{entry.notes && <p className="mt-1 text-sand-600">{entry.notes}</p>}</li>) : <li className="text-sm text-sand-500">Belum ada pembaruan.</li>}</ol>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={`/portal/${order.publicToken}`} className="inline-flex w-full justify-center rounded-full border border-brand-300 px-4 py-3 text-sm font-extrabold text-brand-700 hover:bg-brand-50 sm:w-auto">Buka pembayaran & status</Link>
      </div>
    </div>
    {payable && <MobileActionBar label={awaitingDownPayment ? "DP yang perlu dibayar" : "Sisa tagihan"} value={formatRupiah(amountDue)} action={order.nextAction === "REUPLOAD_PAYMENT" ? "Unggah ulang bukti" : "Bayar sekarang"} href={nextHref} />}
  </main>;
}

function Summary({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return <div className={`rounded-xl border p-3 ${strong ? "border-brand-300 bg-brand-50" : "border-sand-100 bg-sand-50"}`}><dt className="text-[11px] font-bold uppercase tracking-wide text-sand-500">{label}</dt><dd className={`mt-1 text-sm ${strong ? "font-extrabold text-brand-800" : "font-bold text-sand-800"}`}>{formatRupiah(value)}</dd></div>;
}
