import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { PaymentBadge } from "@/components/badges";
import { Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
  METODE_PENGIRIMAN_LABEL,
  ORDER_PAYMENT_LABEL,
  ORDER_PROGRESS_LABEL,
} from "@/lib/domain";
import { computeBilling } from "@/lib/billing";
import type {
  OrderStatus,
  OrderPaymentStatus,
  OrderProgressStatus,
  PaymentScheme,
  DpTipe,
  PaymentType,
  PaymentVerification,
  MetodePengiriman,
} from "@/lib/types";
import { Collapsible } from "@/components/Collapsible";
import { ProofViewerButton } from "@/components/ProofViewerButton";
import { OrderStatusControl } from "./OrderStatusControl";
import { CancelOrderForm } from "./CancelOrderForm";
import { RefundForm } from "./RefundForm";
import { PaymentForm } from "./PaymentForm";
import { PaymentActions } from "./PaymentActions";
import { CopyPortalLink } from "./CopyPortalLink";
import { getSession } from "@/lib/session";
import { reconcileGatewayPayment } from "../actions";
import { promoPricer, promoRulesText, type PromoRule } from "@/lib/quantity-promo";

export const dynamic = "force-dynamic";

type OrderDetail = {
  id: string;
  campaignId: string;
  namaPembeli: string;
  kontak: string;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  orderProgressStatus: OrderProgressStatus | "CANCELLED" | "REJECTED";
  orderProgressIsCustom: boolean;
  catatan: string | null;
  alasanBatal: string | null;
  refundStatus: "NOT_REQUIRED" | "PENDING" | "COMPLETED" | null;
  refundAmount: string | null;
  refundNote: string | null;
  refundCompletedAt: string | null;
  tokenAkses: string;
  metodePengiriman: MetodePengiriman | null;
  alamatPengiriman: string | null;
  promoDiterapkan: { name: string; originalTotal: number; discountTotal: number } | null;
  items: {
    id: string;
    jumlah: number;
    hargaSaatPesan: string;
    hargaKatalog: string;
    warna: string | null;
    ukuran: string | null;
    // DP kustom Produk (v2.3.7 §3.18) — snapshot DP efektif saat pesanan
    // dibuat; null berarti mengikuti DP Batch PO (order.campaign.dp...).
    dpTipe: DpTipe | null;
    dpPercent: number | null;
    dpNominal: string | null;
    variant: { namaVarian: string; gambarUrl: string | null };
  }[];
  payments: {
    id: string;
    jenis: PaymentType;
    jumlah: string;
    tanggal: string;
    buktiFile: string | null;
    statusVerifikasi: PaymentVerification;
    channel?: "MANUAL_TRANSFER" | "GATEWAY";
    gatewayOrderId?: string | null;
    gatewayProvider?: string | null;
    gatewayReference?: string | null;
    gatewayStatus?: string | null;
    attemptNumber?: number;
  }[];
  shopeeCheckouts: {
    id: string;
    submittedAmount: string;
    verifiedAmount: string | null;
    externalReference: string;
    proofFile: string | null;
    status: "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED";
    rejectionReason: string | null;
    submittedAt: string;
  }[];
  statusLogs?: {
    id: string;
    statusLama: OrderStatus | null;
    statusBaru: OrderStatus;
    catatan: string | null;
    createdAt: string;
    dibuatOleh: { name: string } | null;
  }[];
  campaign: {
    id: string;
    namaProduk: string;
    paymentScheme: PaymentScheme;
    dpTipe: DpTipe | null;
    dpPercent: number | null;
    dpNominal: string | null;
    deadlinePelunasan: string | null;
    promotion: { name: string; promoMinQuantity: number | null; promoRules?: PromoRule[]; promoDiscountPerUnit: string; isActive: boolean } | null;
  };
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();

  let order: OrderDetail;
  try {
    order = await api.get<OrderDetail>(`/pesanan/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const billing = computeBilling({
    items: order.items,
    paymentScheme: order.campaign.paymentScheme,
    dpTipe: order.campaign.dpTipe,
    dpPercent: order.campaign.dpPercent,
    dpNominal: order.campaign.dpNominal,
    payments: [...order.payments, ...order.shopeeCheckouts.map((credit) => ({
      jumlah: credit.status === "VERIFIED" ? credit.verifiedAmount ?? credit.submittedAmount : credit.submittedAmount,
      statusVerifikasi: (credit.status === "VERIFIED" ? "TERVERIFIKASI" : credit.status === "REJECTED" ? "DITOLAK" : "MENUNGGU_VERIFIKASI") as PaymentVerification,
    }))],
  });
  const totalQty = order.items.reduce((s, it) => s + it.jumlah, 0);
  const promotion = order.campaign.promotion;
  const promo = promoPricer(promotion, order.items.map((item) => ({ price: Number(item.hargaKatalog), quantity: item.jumlah })));
  const adaPembayaranTerverifikasi = order.payments.some((p) => p.statusVerifikasi === "TERVERIFIKASI");

  const dibatalkan = order.status === "DIBATALKAN";
  // Bagian Shopee tidak dihitung: pengembaliannya lewat Shopee, bukan Seller.
  const danaDiterima = order.payments.filter((p) => p.statusVerifikasi === "TERVERIFIKASI").reduce((sum, p) => sum + Number(p.jumlah), 0);
  const perluRefund = ["DIBATALKAN", "DITOLAK"].includes(order.status) && danaDiterima > 0;
  const refundTercatat = order.refundStatus === "COMPLETED" && order.refundAmount !== null;
  const deadline = order.campaign.deadlinePelunasan
    ? new Date(order.campaign.deadlinePelunasan)
    : null;
  const deadlineDekat =
    deadline &&
    !billing.lunas &&
    !dibatalkan &&
    // eslint-disable-next-line react-hooks/purity -- server render needs a request-time deadline comparison
    deadline.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000;
  const deadlineLewat =
    // eslint-disable-next-line react-hooks/purity -- server render needs a request-time deadline comparison
    deadline && !billing.lunas && !dibatalkan && deadline.getTime() < Date.now();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href={`/pre-orders/${order.campaignId}?tab=pesanan`}
          className="text-sm text-sand-500 hover:text-sand-700"
        >
          ← {order.campaign.namaProduk}
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-sand-900">
                {order.namaPembeli || "(Nama belum diisi)"}
              </h1>
              <span className="rounded-full bg-sun-100 px-3 py-1 text-xs font-bold text-sun-900 ring-1 ring-inset ring-sun-500/25">
                Pembayaran: {ORDER_PAYMENT_LABEL[order.paymentStatus]}
              </span>
              <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-900 ring-1 ring-inset ring-brand-600/25">
                Pesanan: {ORDER_PROGRESS_LABEL[order.orderProgressStatus]}
              </span>
              {(!order.namaPembeli || !order.kontak) && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Data belum lengkap
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-sand-500">
              {order.kontak || "kontak kosong"} · {order.items.length} varian ·{" "}
              {totalQty} unit
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {adaPembayaranTerverifikasi && (
              <LinkButton href={`/api/pesanan/${id}/invoice`} variant="secondary" target="_blank">
                Unduh Invoice
              </LinkButton>
            )}
            {!dibatalkan && (
              <LinkButton href={`/pesanan/${id}/edit`} variant="secondary">
                Edit pesanan
              </LinkButton>
            )}
          </div>
        </div>
      </div>

      {dibatalkan && order.alasanBatal && (
        <div className="rounded-lg bg-sand-100 px-4 py-3 text-sm text-sand-600">
          <b>Pesanan dibatalkan.</b> Alasan: {order.alasanBatal}
        </div>
      )}

      {(deadlineLewat || deadlineDekat) && (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            deadlineLewat
              ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
              : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
          }`}
        >
          {deadlineLewat ? "⚠ Deadline pelunasan terlewat" : "⏰ Mendekati deadline pelunasan"}
          {" — "}
          {formatTanggal(deadline)} · sisa {formatRupiah(billing.sisa)}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Kiri: billing + pembayaran */}
        <div className="space-y-6 lg:col-span-2">
          {/* Billing */}
          <Card>
            <CardHeader title="Ringkasan tagihan" />
            {order.promoDiterapkan ? (
              <div className="border-b border-sand-100 px-5 py-3 text-sm">
                <p className="font-semibold text-emerald-700">Promo {order.promoDiterapkan.name} diterapkan: hemat {formatRupiah(order.promoDiterapkan.discountTotal)}. Total dan sisa tagihan di bawah sudah termasuk potongan.</p>
              </div>
            ) : promotion && (
              <div className="border-b border-sand-100 px-5 py-3 text-sm">
                {!promotion.isActive ? (
                  <p className="text-sand-600">Promo {promotion.name} saat ini nonaktif. Total dan sisa tagihan tetap mengikuti harga yang tersimpan pada pesanan.</p>
                ) : !promo.applies ? (
                  <p className="text-sand-600">Pesanan ini belum memenuhi semua syarat promo {promotion.name}: {promoRulesText(promotion)}.</p>
                ) : (
                  <p className="font-semibold text-amber-700">Harga tersimpan pada pesanan ini belum mencerminkan promo {promotion.name}. Periksa sebelum membuat tagihan pelunasan.</p>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 divide-x divide-y divide-sand-100 sm:grid-cols-4 sm:divide-y-0">
              <div className="px-5 py-4">
                <p className="text-xs uppercase tracking-wide text-sand-500">
                  Total
                </p>
                <p className="mt-1 text-lg font-semibold text-sand-900">
                  {formatRupiah(billing.total)}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xs uppercase tracking-wide text-sand-500">
                  Terbayar
                </p>
                <p className="mt-1 text-lg font-semibold text-emerald-600">
                  {formatRupiah(billing.dibayar)}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xs uppercase tracking-wide text-sand-500">
                  Sisa tagihan
                </p>
                <p
                  className={`mt-1 text-lg font-semibold ${billing.sisa > 0 ? "text-rose-600" : "text-emerald-600"}`}
                >
                  {formatRupiah(billing.sisa)}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xs uppercase tracking-wide text-sand-500">
                  {order.campaign.paymentScheme === "DP_PELUNASAN"
                    ? // DP kustom per Produk (v2.3.7 §3.18) — bila ada item yang
                      // memakai DP sendiri, target DP tidak lagi satu persen/
                      // nominal seragam untuk seluruh pesanan.
                      order.items.some((item) => item.dpTipe !== null)
                      ? "Target DP (kustom per Produk)"
                      : order.campaign.dpTipe === "NOMINAL"
                        ? "Target DP (nominal)"
                        : `Target DP (${order.campaign.dpPercent ?? 50}%)`
                    : "Menunggu verifikasi"}
                </p>
                <p className="mt-1 text-lg font-semibold text-sand-700">
                  {order.campaign.paymentScheme === "DP_PELUNASAN"
                    ? formatRupiah(billing.dpTarget)
                    : formatRupiah(billing.menungguVerifikasi)}
                </p>
              </div>
            </div>
          </Card>

          {/* Item pesanan (keranjang) — v1.5 */}
          <Card>
            <CardHeader title={`Item pesanan (${order.items.length})`} />
            <div className="divide-y divide-sand-100">
              {order.items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    {it.variant.gambarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={it.variant.gambarUrl}
                        alt={it.variant.namaVarian}
                        className="h-10 w-10 rounded object-cover ring-1 ring-sand-200"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded bg-sand-100 text-xs text-sand-400">
                        —
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sand-900">
                        {it.variant.namaVarian}
                        {it.warna && (
                          <span className="ml-2 rounded-full bg-sand-100 px-2 py-0.5 text-xs font-medium text-sand-600">
                            {it.warna}
                          </span>
                        )}
                        {it.ukuran && <span className="text-xs text-sand-600">Ukuran {it.ukuran}</span>}
                      </p>
                      <p className="text-xs text-sand-500">
                        {it.jumlah} × {formatRupiah(it.hargaSaatPesan)}
                      </p>
                    </div>
                  </div>
                  <span className="font-medium text-sand-800">
                    {formatRupiah(Number(it.hargaSaatPesan) * it.jumlah)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Daftar pembayaran */}
          <Card>
            <CardHeader
              title="Pembayaran"
              subtitle="Hanya pembayaran terverifikasi yang mengurangi sisa tagihan."
            />
            {order.payments.length === 0 && order.shopeeCheckouts.length === 0 ? (
              <EmptyState title="Belum ada pembayaran tercatat" />
            ) : (
              <div className="divide-y divide-sand-100">
                {order.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sand-900">
                          {formatRupiah(p.jumlah)}
                        </span>
                        <span className="rounded bg-sand-100 px-1.5 py-0.5 text-xs text-sand-600">
                          {PAYMENT_TYPE_LABEL[p.jenis]}
                        </span>
                        <PaymentBadge status={p.statusVerifikasi} />
                      </div>
                      <p className="mt-0.5 text-xs text-sand-500">
                        {formatTanggal(p.tanggal)}
                        {p.buktiFile && (
                          <>
                            {" · "}
                            <ProofViewerButton url={p.buktiFile} className="text-sand-700 underline" />
                          </>
                        )}
                      </p>
                      {p.channel === "GATEWAY" && <div className="mt-2 space-y-0.5 text-xs text-sand-500"><p>Gateway: <strong>{p.gatewayProvider?.toUpperCase() ?? "—"}</strong> · status <strong>{p.gatewayStatus ?? "PENDING"}</strong> · attempt #{p.attemptNumber ?? 1}</p><p className="font-mono">{p.gatewayOrderId}{p.gatewayReference ? ` · ref ${p.gatewayReference}` : ""}</p></div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2"><PaymentActions paymentId={p.id} status={p.statusVerifikasi} gateway={p.channel === "GATEWAY" ? { orderId: id, canSync: session?.role === "SELLER", gatewayStatus: p.gatewayStatus } : undefined} />{session?.role === "ADMIN" && p.gatewayOrderId && <><form action={reconcileGatewayPayment.bind(null,id,p.gatewayOrderId)}><button className="min-h-9 rounded-lg border border-brand-300 px-3 text-xs font-bold text-brand-700">Sinkronkan ulang</button></form><Link href={`/payments/${p.id}/audit`} className="min-h-9 rounded-lg border border-sand-300 px-3 py-2 text-xs font-bold text-sand-700">Log gateway</Link></>}</div>
                  </div>
                ))}
              </div>
            )}
            {order.shopeeCheckouts.length > 0 && <div className="border-t border-sand-100 px-5 py-4"><p className="text-sm font-extrabold text-sand-900">Checkout Shopee</p><p className="mt-1 text-xs text-sand-500">Bagian harga yang dibayar pembeli di Shopee. Cocokkan di Shopee Seller sebelum pesanan dikirim.</p><div className="mt-2 space-y-2">{order.shopeeCheckouts.map((credit) => <div key={credit.id} className="rounded-xl bg-orange-50 p-3 text-sm text-orange-950"><div className="flex flex-wrap items-center justify-between gap-2"><p><strong>{formatRupiah(credit.verifiedAmount ?? credit.submittedAmount)}</strong> · transaksi <span className="font-mono">{credit.externalReference}</span></p><span className="rounded bg-white px-2 py-1 text-xs font-bold">{credit.status === "VERIFIED" ? "Dialihkan ke Shopee" : credit.status === "REJECTED" ? "Ditolak" : "Menunggu verifikasi"}</span></div>{credit.proofFile && <ProofViewerButton url={credit.proofFile} className="mt-1 inline-block text-xs font-semibold underline" />}{credit.rejectionReason && <p className="mt-1 text-xs font-semibold text-rose-700">Alasan: {credit.rejectionReason}</p>}</div>)}</div></div>}

            {!dibatalkan && (
              <div className="border-t border-sand-100 bg-sand-50/50 px-5 py-4">
                <Collapsible title="Catat pembayaran baru">
                  <PaymentForm
                    orderId={id}
                    scheme={order.campaign.paymentScheme}
                    sisaDp={Math.max(billing.dpTarget - billing.dibayar, 0)}
                    sisaTotal={billing.sisa}
                  />
                </Collapsible>
              </div>
            )}
          </Card>

          {/* Riwayat status pesanan (FR-4.5) */}
          <Card>
            <CardHeader title="Riwayat status pesanan" />
            {(order.statusLogs ?? []).length === 0 ? (
              <EmptyState title="Belum ada riwayat" />
            ) : (
              <ol className="space-y-4 px-6 py-5">
                {(order.statusLogs ?? []).map((log) => (
                  <li key={log.id} className="relative pl-6">
                    <span className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                    <p className="text-sm text-sand-800">
                      {log.statusLama
                        ? `${ORDER_STATUS_LABEL[log.statusLama]} → `
                        : ""}
                      <span className="font-medium">
                        {ORDER_STATUS_LABEL[log.statusBaru]}
                      </span>
                    </p>
                    {log.catatan && (
                      <p className="mt-0.5 text-sm text-sand-600">
                        {log.catatan}
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-sand-400">
                      {formatWaktu(log.createdAt)}
                      {log.dibuatOleh?.name ? ` · ${log.dibuatOleh.name}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        {/* Kanan: kontrol status + batalkan */}
        <div className="space-y-6">
          <Card className="p-5">
            <CopyPortalLink token={order.tokenAkses} />
          </Card>
          {perluRefund && (
            <div id="refund" className="scroll-mt-24">
              <Card className="p-5">
                <h2 className="text-sm font-extrabold text-sand-900">Pengembalian dana</h2>
                {refundTercatat ? (
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-3"><dt className="text-sand-500">Diterima dari Buyer</dt><dd className="font-semibold text-sand-900">{formatRupiah(danaDiterima)}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-sand-500">Dikembalikan</dt><dd className="font-semibold text-sand-900">{formatRupiah(order.refundAmount)}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-sand-500">Dicatat</dt><dd className="text-sand-700">{formatTanggal(order.refundCompletedAt)}</dd></div>
                    {order.refundNote && <p className="whitespace-pre-wrap border-t border-sand-100 pt-2 text-sand-700">{order.refundNote}</p>}
                  </dl>
                ) : (
                  <>
                    <p className="mt-1 text-sm leading-6 text-sand-600">Pesanan ini batal setelah Buyer membayar {formatRupiah(danaDiterima)}. Transfer dananya di luar Serahin, lalu catat nominalnya di sini.</p>
                    <RefundForm orderId={id} dibayar={danaDiterima} />
                  </>
                )}
              </Card>
            </div>
          )}
          {order.metodePengiriman && (
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-sand-500">
                Pengiriman (pelunasan)
              </p>
              <p className="mt-1 text-sm font-medium text-sand-900">
                {METODE_PENGIRIMAN_LABEL[order.metodePengiriman]}
              </p>
              {order.metodePengiriman === "EKSPEDISI" && (
                <p className="mt-1 whitespace-pre-wrap text-sm text-sand-700">
                  {order.alamatPengiriman || "(Alamat belum diisi)"}
                </p>
              )}
              {order.metodePengiriman === "SHOPEE" && (
                <p className="mt-1 text-xs text-sand-500">
                  Pembeli checkout via Shopee — tidak memerlukan alamat manual.
                </p>
              )}
            </Card>
          )}
          {!['DIBATALKAN', 'DITOLAK'].includes(order.status) && (
            <>
              <Card className="p-5">
                <OrderStatusControl
                  orderId={id}
                  current={order.orderProgressStatus as OrderProgressStatus}
                  isCustom={order.orderProgressIsCustom}
                />
              </Card>
              <Card className="p-5">
                <CancelOrderForm orderId={id} />
              </Card>
            </>
          )}
          {order.catatan && (
            <Card className="p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-sand-500">
                Catatan pesanan
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-sand-700">
                {order.catatan}
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
