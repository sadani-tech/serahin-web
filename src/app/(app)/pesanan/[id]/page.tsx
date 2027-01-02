import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { ActionButton } from "@/components/SubmitButton";
import { PaymentBadge } from "@/components/badges";
import { Notice, PageHeader, PageIcon, Pill } from "@/components/page";
import { Card, CardHeader, LinkButton } from "@/components/ui";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/format";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
  METODE_PENGIRIMAN_LABEL,
  ORDER_PAYMENT_LABEL,
  ORDER_PROGRESS_LABEL,
  GATEWAY_STATUS,
  orderPaymentTone,
  orderProgressTone,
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
import { appliedDiscountName, promoPricer, promoRulesText, type PromoRule } from "@/lib/quantity-promo";

export const dynamic = "force-dynamic";

type OrderDetail = {
  id: string;
  campaignId: string;
  namaPembeli: string;
  kontak: string;
  email?: string | null;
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

  const unverified = order.payments.filter((p) => p.statusVerifikasi === "MENUNGGU_VERIFIKASI" && p.channel !== "GATEWAY");
  const dpScheme = order.campaign.paymentScheme === "DP_PELUNASAN";
  const closed = ["DIBATALKAN", "DITOLAK"].includes(order.status);

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: `/pre-orders/${order.campaignId}?tab=pesanan`, label: order.campaign.namaProduk }}
        backAlso={[{ href: "/pesanan", label: "Pesanan" }, { href: "/verifikasi", label: "Verifikasi" }]}
        title={order.namaPembeli || "Nama belum diisi"}
        badge={<>
          <Pill tone={orderPaymentTone(order.paymentStatus)}>{ORDER_PAYMENT_LABEL[order.paymentStatus]}</Pill>
          <Pill tone={orderProgressTone(order.orderProgressStatus)}>{ORDER_PROGRESS_LABEL[order.orderProgressStatus]}</Pill>
        </>}
        description={<>{[...new Set([order.kontak, order.email])].filter(Boolean).join(" · ") || "Kontak belum diisi"} · {totalQty} unit dari {order.items.length} varian</>}
        actions={<>
          {adaPembayaranTerverifikasi && <LinkButton href={`/api/pesanan/${id}/invoice`} variant="secondary" target="_blank">Unduh invoice</LinkButton>}
          {!dibatalkan && <LinkButton href={`/pesanan/${id}/edit`} variant="secondary">Ubah pesanan</LinkButton>}
        </>}
      />

      {dibatalkan && order.alasanBatal && <Notice><b>Pesanan dibatalkan.</b> Alasan: {order.alasanBatal}</Notice>}
      {!closed && (!order.namaPembeli || !order.kontak) && <Notice tone="warn"><b>Data pembeli belum lengkap.</b> Isi nama dan kontak lewat Ubah pesanan.</Notice>}
      {unverified.length > 0 && <Notice tone="warn"><b>{unverified.length} pembayaran menunggu verifikasi.</b> Cocokkan dengan mutasi rekening, lalu verifikasi di bagian Pembayaran.</Notice>}
      {(deadlineLewat || deadlineDekat) && (
        <Notice tone={deadlineLewat ? "danger" : "warn"}><b>{deadlineLewat ? "Batas pelunasan sudah lewat" : "Batas pelunasan sudah dekat"}</b>, {formatTanggal(deadline)}. Sisa {formatRupiah(billing.sisa)}.</Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <dl className="divide-y divide-sand-100 sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                ["Total tagihan", billing.total, "text-sand-900"],
                ["Sudah dibayar", billing.dibayar, "text-brand-700"],
                ["Sisa", billing.sisa, billing.sisa > 0 ? "text-rose-700" : "text-brand-700"],
              ].map(([label, value, color]) => (
                <div key={label} className="flex min-w-0 items-baseline justify-between gap-3 px-4 py-3 sm:block sm:px-5 sm:py-4">
                  <dt className="text-sm font-bold text-sand-500">{label}</dt>
                  <dd className={`text-base font-extrabold tabular-nums tracking-tight sm:mt-1 sm:text-2xl ${color}`}>{formatRupiah(value)}</dd>
                </div>
              ))}
            </dl>
            {(dpScheme || billing.menungguVerifikasi > 0 || order.promoDiterapkan || promotion) && (
              <div className="space-y-1 border-t border-sand-100 bg-sand-50/60 px-4 py-3 text-sm text-sand-600 sm:px-5">
                {dpScheme && <p>DP yang diminta <b className="text-sand-900">{formatRupiah(billing.dpTarget)}</b>{order.items.some((item) => item.dpTipe !== null) ? " (sebagian produk punya DP sendiri)" : order.campaign.dpTipe === "NOMINAL" ? "" : ` (${order.campaign.dpPercent ?? 50}% dari total)`}</p>}
                {billing.menungguVerifikasi > 0 && <p>Menunggu verifikasi <b className="text-sand-900">{formatRupiah(billing.menungguVerifikasi)}</b></p>}
                {order.promoDiterapkan ? (
                  <p>{appliedDiscountName(order.promoDiterapkan.name)} sudah dipakai, hemat <b className="text-brand-700">{formatRupiah(order.promoDiterapkan.discountTotal)}</b></p>
                ) : promotion && (
                  !promotion.isActive ? <p>Promo {promotion.name} sedang nonaktif, jadi harga tidak berubah.</p>
                    : !promo.applies ? <p>Belum memenuhi syarat promo {promotion.name}: {promoRulesText(promotion)}.</p>
                    : <p className="font-bold text-accent-700">Harga pesanan ini belum dipotong promo {promotion.name}. Periksa sebelum menagih pelunasan.</p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Pembayaran" subtitle="Sisa tagihan berkurang setelah pembayaran diverifikasi." />
            {order.payments.length === 0 && order.shopeeCheckouts.length === 0 ? (
              <p className="px-5 py-6 text-sm text-sand-500">Belum ada pembayaran.</p>
            ) : (
              <ul className="divide-y divide-sand-100">
                {order.payments.map((p) => (
                  <li key={p.id} className="space-y-3 px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-extrabold tabular-nums text-sand-900">{formatRupiah(p.jumlah)}</p>
                        <p className="mt-0.5 text-sm text-sand-500">
                          {PAYMENT_TYPE_LABEL[p.jenis]} · {p.channel === "GATEWAY" ? "Otomatis" : "Transfer manual"} · {formatTanggal(p.tanggal)}
                          {p.buktiFile && <> · <ProofViewerButton url={p.buktiFile} className="font-bold text-brand-700 hover:underline" /></>}
                        </p>
                      </div>
                      <PaymentBadge status={p.statusVerifikasi} />
                    </div>
                    {p.channel === "GATEWAY" && (
                      <p className="break-all text-xs leading-5 text-sand-500">
                        {p.gatewayProvider?.toUpperCase() ?? "Penyedia"}: {GATEWAY_STATUS[p.gatewayStatus ?? "PENDING"] ?? p.gatewayStatus}{(p.attemptNumber ?? 1) > 1 ? `, percobaan ke-${p.attemptNumber}` : ""}. No. {p.gatewayOrderId}{p.gatewayReference ? `, ref ${p.gatewayReference}` : ""}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 empty:hidden">
                      <PaymentActions paymentId={p.id} status={p.statusVerifikasi} gateway={p.channel === "GATEWAY" ? { orderId: id, canSync: session?.role === "SELLER", gatewayStatus: p.gatewayStatus } : undefined} />
                      {session?.role === "ADMIN" && p.gatewayOrderId && <>
                        <form action={reconcileGatewayPayment.bind(null, id, p.gatewayOrderId)}><ActionButton className="min-h-9 rounded-full border border-brand-300 px-3.5 text-xs font-bold text-brand-700 hover:bg-brand-50">Sinkronkan ulang</ActionButton></form>
                        <Link href={`/payments/${p.id}/audit`} className="inline-flex min-h-9 items-center rounded-full border border-sand-300 px-3.5 text-xs font-bold text-sand-700 hover:bg-sand-50">Riwayat gateway</Link>
                      </>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {order.shopeeCheckouts.length > 0 && (
              <div className="border-t border-sand-100 px-4 py-4 sm:px-5">
                <h3 className="text-sm font-extrabold text-sand-900">Dibayar lewat Shopee</h3>
                <p className="mt-0.5 text-sm text-sand-500">Cocokkan di Shopee Seller sebelum pesanan dikirim.</p>
                <ul className="mt-3 space-y-2">
                  {order.shopeeCheckouts.map((credit) => (
                    <li key={credit.id} className="rounded-xl bg-accent-50 p-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sand-700"><b className="text-sand-900">{formatRupiah(credit.verifiedAmount ?? credit.submittedAmount)}</b> · transaksi <span className="font-mono">{credit.externalReference}</span></p>
                        <Pill tone={credit.status === "VERIFIED" ? "good" : credit.status === "REJECTED" ? "danger" : "warn"}>{credit.status === "VERIFIED" ? "Mengurangi tagihan" : credit.status === "REJECTED" ? "Ditolak" : "Menunggu verifikasi"}</Pill>
                      </div>
                      {credit.proofFile && <ProofViewerButton url={credit.proofFile} className="mt-1 inline-block text-sm font-bold text-brand-700 hover:underline" />}
                      {credit.rejectionReason && <p className="mt-1 text-sm text-rose-700">Alasan: {credit.rejectionReason}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!dibatalkan && (
              <div className="border-t border-sand-100 px-4 py-4 sm:px-5">
                <Collapsible title="Catat pembayaran secara manual">
                  <PaymentForm orderId={id} scheme={order.campaign.paymentScheme} sisaDp={Math.max(billing.dpTarget - billing.dibayar, 0)} sisaTotal={billing.sisa} />
                </Collapsible>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Isi pesanan" />
            <ul className="divide-y divide-sand-100">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  {it.variant.gambarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.variant.gambarUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  ) : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="box" /></span>}
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-bold text-sand-900">{it.variant.namaVarian}</p>
                    <p className="text-sm text-sand-500">{[it.warna, it.ukuran && `ukuran ${it.ukuran}`, `${it.jumlah} × ${formatRupiah(it.hargaSaatPesan)}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <b className="shrink-0 tabular-nums text-sand-900">{formatRupiah(Number(it.hargaSaatPesan) * it.jumlah)}</b>
                </li>
              ))}
            </ul>
            {order.catatan && <p className="whitespace-pre-wrap border-t border-sand-100 px-4 py-3 text-sm text-sand-700 sm:px-5"><b>Catatan pembeli:</b> {order.catatan}</p>}
          </Card>

          {(order.statusLogs ?? []).length > 0 && (
            <Card className="px-4 py-4 sm:px-5">
              <Collapsible title={`Riwayat status (${order.statusLogs!.length})`}>
                <ol className="space-y-4">
                  {order.statusLogs!.map((log) => (
                    <li key={log.id} className="relative pl-6">
                      <span className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
                      <p className="text-sm text-sand-800">{log.statusLama ? `${ORDER_STATUS_LABEL[log.statusLama]} menjadi ` : ""}<b>{ORDER_STATUS_LABEL[log.statusBaru]}</b></p>
                      {log.catatan && <p className="mt-0.5 text-sm text-sand-600">{log.catatan}</p>}
                      <p className="mt-0.5 text-xs text-sand-500">{formatWaktu(log.createdAt)}{log.dibuatOleh?.name ? ` · ${log.dibuatOleh.name}` : ""}</p>
                    </li>
                  ))}
                </ol>
              </Collapsible>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {perluRefund && (
            <Card id="refund" className="scroll-mt-24 p-4 sm:p-5">
              <h2 className="text-base font-extrabold text-sand-900">Pengembalian dana</h2>
              {refundTercatat ? (
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-sand-500">Diterima dari Buyer</dt><dd className="font-bold text-sand-900">{formatRupiah(danaDiterima)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-sand-500">Dikembalikan</dt><dd className="font-bold text-sand-900">{formatRupiah(order.refundAmount)}</dd></div>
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
          )}
          {!closed && <Card className="p-4 sm:p-5"><OrderStatusControl orderId={id} current={order.orderProgressStatus as OrderProgressStatus} isCustom={order.orderProgressIsCustom} /></Card>}
          {order.metodePengiriman && (
            <Card className="p-4 sm:p-5">
              <h2 className="text-base font-extrabold text-sand-900">Pengiriman</h2>
              <p className="mt-1 text-sm font-bold text-sand-800">{METODE_PENGIRIMAN_LABEL[order.metodePengiriman]}</p>
              {order.metodePengiriman === "EKSPEDISI" && <p className="mt-1 whitespace-pre-wrap text-sm text-sand-700">{order.alamatPengiriman || "Alamat belum diisi"}</p>}
              {order.metodePengiriman === "SHOPEE" && <p className="mt-1 text-sm text-sand-500">Alamat mengikuti checkout pembeli di Shopee.</p>}
            </Card>
          )}
          <Card className="p-4 sm:p-5"><CopyPortalLink token={order.tokenAkses} /></Card>
          {!closed && <CancelOrderForm orderId={id} />}
        </div>
      </div>
    </div>
  );
}
