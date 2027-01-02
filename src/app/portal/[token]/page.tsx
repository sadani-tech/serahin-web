import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { api, ApiError } from "@/lib/api";
import type { Billing } from "@/lib/billing";
import { buyerProgress } from "@/lib/buyer-order";
import type { ChatStore } from "@/lib/chat";
import { formatRupiah } from "@/lib/format";
import { appliedDiscountName } from "@/lib/quantity-promo";
import { METODE_PENGIRIMAN_LABEL, ORDER_PAYMENT_LABEL, orderPaymentTone } from "@/lib/domain";
import type { OrderStatus, OrderPaymentStatus, OrderProgressStatus, PaymentScheme, MetodePengiriman } from "@/lib/types";
import { BuyerHeader } from "@/components/buyer/BuyerHeader";
import { OrderProgress } from "@/components/buyer/OrderProgress";
import { canChat, ChatButtons } from "@/components/chat/ChatButtons";
import { Notice, PageHeader, PageIcon, Pill } from "@/components/page";
import { Card, CardHeader } from "@/components/ui";
import { PublicFooter } from "@/components/PublicFooter";
import { RichText } from "@/components/RichText";
import type { TransferAccount } from "@/components/TransferAccountList";
import { PortalPaymentForm } from "./PortalPaymentForm";
import { PortalSettlementForm } from "./PortalSettlementForm";
import { PaymentStatusRefresh } from "./PaymentStatusRefresh";
import { CopyButton } from "@/components/CopyButton";
import { MobileActionBar } from "@/components/mobile/MobileActionBar";
import { getSession } from "@/lib/session";

type PortalOrder = {
  id: string;
  seller: ChatStore | null;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  orderProgressStatus: OrderProgressStatus | "CANCELLED" | "REJECTED";
  alasanBatal: string | null;
  metodePengiriman: MetodePengiriman | null;
  alamatPengiriman: string | null;
  items: {
    id: string;
    jumlah: number;
    hargaSaatPesan: string;
    hargaSebelumPromo: number | null;
    warna: string | null;
    ukuran: string | null;
    variant: { namaVarian: string; gambarUrl: string | null };
  }[];
  settlement: { stage: boolean; unsettledItemIds: string[]; pendingItemIds: string[] };
  campaign: {
    namaProduk: string;
    estimasiPengiriman?: string | null;
    paymentScheme: PaymentScheme;
    deskripsiPelunasan: string | null;
    linkCheckoutShopee: string | null;
    nominalCheckoutShopee: number | null;
  };
  billing: Billing;
  promotion: { name: string; originalTotal: number; discountTotal: number } | null;
  payments: Array<{
    id: string;
    jenis: string;
    jumlah: number;
    tanggal: string;
    channel: "MANUAL_TRANSFER" | "GATEWAY";
    statusVerifikasi: string;
    rejectionReason?: string | null;
    gatewayStatus: string | null;
    gatewayProvider: string | null;
    gatewayMethod: string | null;
    attemptNumber: number | null;
    expiresAt: string | null;
    paidAt: string | null;
  }>;
  shopeeCheckouts?: Array<{
    id: string;
    jumlah: number;
    statusVerifikasi: string;
    externalReference: string;
    submittedAt: string;
  }>;
  paymentChannel: "MANUAL_TRANSFER" | "GATEWAY";
  manualTransfer?: {
    bankName: string | null;
    accountNumber: string | null;
    accountHolderName: string | null;
  } | null;
  manualTransfers?: TransferAccount[];
  // v2.1 — pembayaran otomatis (payment gateway)
  gatewayEnabled?: boolean;
  pendingGateway?: {
    amount?: number;
    paymentUrl: string | null;
    vaNumber: string | null;
    qrString: string | null;
    expiresAt: string | null;
  } | null;
};

export const dynamic = "force-dynamic";

function formatTanggal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date) + " WIB";
}

function paymentMethodLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  const banks: Record<string, string> = {
    VA_013: "Virtual Account Permata",
    VA_002: "Virtual Account BRI",
    VA_022: "Virtual Account CIMB Niaga",
  };
  return banks[code] ?? (code === "VA" ? "Virtual Account" : code);
}

export const metadata: Metadata = {
  title: "Status Pesanan — Serahin",
  robots: { index: false, follow: false },
};

const PAYMENT_STATUS: Record<string, { label: string; tone: "good" | "warn" | "danger" | "muted" }> = {
  PAID: { label: "Diterima", tone: "good" },
  TERVERIFIKASI: { label: "Diterima", tone: "good" },
  PENDING: { label: "Menunggu dibayar", tone: "warn" },
  MENUNGGU_PEMBAYARAN: { label: "Menunggu dibayar", tone: "warn" },
  MENUNGGU_VERIFIKASI: { label: "Diperiksa Seller", tone: "warn" },
  FAILED: { label: "Gagal", tone: "danger" },
  DITOLAK: { label: "Ditolak", tone: "danger" },
  EXPIRED: { label: "Kedaluwarsa", tone: "muted" },
  KEDALUWARSA: { label: "Kedaluwarsa", tone: "muted" },
};

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { token } = await params;
  const { payment } = await searchParams;
  const session = await getSession();

  let order: PortalOrder;
  try {
    order = await api.get<PortalOrder>(`/public/order/${token}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const { campaign, billing } = order;
  const shopeeTotal = (order.shopeeCheckouts ?? [])
    .filter((checkout) => checkout.statusVerifikasi === "TERVERIFIKASI")
    .reduce((sum, checkout) => sum + checkout.jumlah, 0);

  const dibatalkan = order.status === "DIBATALKAN";
  const ditolak = order.status === "DITOLAK";
  const baruMasuk = order.status === "BARU_MASUK";

  // v2.1 — link pembayaran gateway yang masih hidup (belum lunas/kedaluwarsa).
  // QRIS charges biasanya tidak punya paymentUrl (GDC qrUrl/redirectUrl kosong
  // di praktiknya) — cek ketiga field, jangan cuma paymentUrl, supaya kartu
  // "lanjutkan pembayaran" tidak hilang untuk QRIS.
  const lanjutGateway =
    !dibatalkan &&
    !ditolak &&
    (order.pendingGateway?.paymentUrl ||
      order.pendingGateway?.vaNumber ||
      order.pendingGateway?.qrString)
      ? order.pendingGateway
      : null;
  const hasPendingGateway = order.payments.some(
    (payment) => payment.channel === "GATEWAY" && payment.gatewayStatus === "PENDING",
  );
  const gatewayPendingAmount = order.pendingGateway?.amount ?? order.payments.find(
    (payment) => payment.channel === "GATEWAY" && payment.gatewayStatus === "PENDING",
  )?.jumlah;
  const gatewayPendingMethod = order.payments.find(
    (payment) => payment.channel === "GATEWAY" && payment.gatewayStatus === "PENDING",
  )?.gatewayMethod;
  const qrCodeDataUrl = lanjutGateway?.qrString
    ? await QRCode.toDataURL(lanjutGateway.qrString, { margin: 1, width: 240 }).catch(() => null)
    : null;

  const isPelunasan =
    campaign.paymentScheme === "DP_PELUNASAN" &&
    billing.dpTarget > 0 &&
    billing.dibayar >= billing.dpTarget;
  const paymentDue =
    campaign.paymentScheme === "DP_PELUNASAN" && billing.dpTarget > 0 && !isPelunasan
      ? Math.max(0, billing.dpTarget - billing.dibayar)
      : billing.sisa;

  // Pembeli boleh mengirim pembayaran sendiri bila masih ada tagihan tahap
  // aktif dan tidak ada pembayaran yang sedang menunggu verifikasi. Dipakai
  // untuk tahap DP/full-payment (satu pembayaran per order) — TIDAK dipakai
  // untuk gate kartu pelunasan per-item di bawah (lihat bisaLunasSebagian):
  // field agregat billing.menungguVerifikasi tidak tahu item mana yang
  // pending, jadi kalau dipakai di sana, satu item pending salah
  // memblokir SELURUH item lain yang belum pernah diajukan sama sekali.
  const bisaBayar =
    !dibatalkan &&
    !ditolak &&
    !lanjutGateway &&
    paymentDue > 0 &&
    billing.menungguVerifikasi === 0;

  // Item mana pun yang belum lunas DAN tidak sedang menunggu verifikasi
  // boleh diajukan pelunasannya — tidak diblokir oleh item lain yang
  // kebetulan sedang pending.
  const bisaLunasSebagian =
    !dibatalkan &&
    !ditolak &&
    !lanjutGateway &&
    order.settlement.stage &&
    order.settlement.unsettledItemIds.length > 0;

  // Semua item sudah punya pelunasan tetapi masih ada selisih (mis. bagian Shopee
  // dikoreksi menyusul): tagih sisanya langsung, tidak lagi per produk.
  const bisaBayarTahapIni =
    bisaBayar && (!order.settlement.stage || order.settlement.unsettledItemIds.length === 0);
  const tagihanAktif = lanjutGateway ? gatewayPendingAmount ?? paymentDue : paymentDue;
  const adaTagihan = Boolean(lanjutGateway) || bisaLunasSebagian || bisaBayarTahapIni;

  const closed = dibatalkan || ditolak;
  const isBuyer = session?.role === "BUYER";
  const hasDownPayment = campaign.paymentScheme === "DP_PELUNASAN" && billing.dpTarget > 0 && billing.dpTarget < billing.total;
  const dueLabel = bisaLunasSebagian ? "Sisa pelunasan" : hasDownPayment && !isPelunasan ? "DP yang harus dibayar" : "Tagihan";
  const paidHere = billing.dibayar - shopeeTotal;
  const latestPayment = [...order.payments].sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0];
  const rejected = latestPayment?.statusVerifikasi === "DITOLAK" && (bisaLunasSebagian || bisaBayarTahapIni) ? latestPayment : null;
  const history = [
    ...order.payments.map((item) => ({
      id: item.id,
      title: item.jenis === "DP" ? "DP" : item.jenis === "LUNAS" ? "Bayar penuh" : "Pelunasan",
      detail: `${item.channel === "GATEWAY" ? paymentMethodLabel(item.gatewayMethod) ?? "Bayar otomatis" : "Transfer manual"} · ${formatTanggal(item.paidAt ?? item.tanggal)}`,
      amount: item.jumlah,
      status: item.channel === "GATEWAY" ? item.gatewayStatus ?? item.statusVerifikasi : item.statusVerifikasi,
      deadline: item.gatewayStatus === "PENDING" ? item.expiresAt : null,
    })),
    ...(order.shopeeCheckouts ?? []).map((item) => ({
      id: item.id,
      title: "Shopee",
      detail: formatTanggal(item.submittedAt),
      amount: item.jumlah,
      status: item.statusVerifikasi,
      deadline: null,
    })),
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-soft">
      <BuyerHeader />

      <main className="dashboard-main mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        <PageHeader
          back={isBuyer ? { href: "/account", label: "Pesanan" } : undefined}
          title={campaign.namaProduk}
          description={campaign.estimasiPengiriman && !closed ? `Perkiraan kirim ${formatTanggal(campaign.estimasiPengiriman).replace(/,.*$/, "")}` : undefined}
          badge={<Pill tone={closed ? "muted" : orderPaymentTone(order.paymentStatus)}>{closed ? (ditolak ? "Ditolak" : "Dibatalkan") : ORDER_PAYMENT_LABEL[order.paymentStatus]}</Pill>}
        />

        {payment === "fallback" && (
          <Notice tone="warn">Pesanan sudah tercatat, tetapi tagihan QRIS belum siap. Tekan Perbarui status dulu. Jika tetap tidak muncul, pilih transfer manual di bawah.</Notice>
        )}
        {closed && <Notice tone={ditolak ? "danger" : "default"}>{ditolak ? "Seller menolak pesanan ini" : "Pesanan ini dibatalkan"}{order.alasanBatal ? `: ${order.alasanBatal}` : "."}</Notice>}
        {baruMasuk && !adaTagihan && billing.menungguVerifikasi === 0 && <Notice>Pesanan Anda sudah masuk dan menunggu persetujuan Seller.</Notice>}
        {billing.menungguVerifikasi > 0 && !closed && <Notice>Pembayaran {formatRupiah(billing.menungguVerifikasi)} sedang diperiksa Seller. Anda tidak perlu mengirim ulang.</Notice>}

        {rejected?.channel === "GATEWAY" && <Notice>Pembayaran sebelumnya tidak berhasil. Silakan bayar lagi lewat formulir di bawah.</Notice>}
        {rejected && rejected.channel !== "GATEWAY" && (
          <Notice tone="danger">
            <b>Pembayaran {formatRupiah(rejected.jumlah)} ditolak Seller.</b>
            {rejected.rejectionReason && <span className="block">Alasan: {rejected.rejectionReason}</span>}
            <span className="block">Kirim ulang lewat formulir di bawah.</span>
          </Notice>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
          <div className="min-w-0 space-y-5">
            {!closed && <Card className="p-4 sm:p-5"><OrderProgress status={buyerProgress(order)} /></Card>}

            {!lanjutGateway && (hasPendingGateway || payment === "fallback") && <Card><PaymentStatusRefresh pending={hasPendingGateway} /></Card>}

            {lanjutGateway && (
              <Card id="bayar" className="scroll-mt-6 lg:scroll-mt-24">
                <CardHeader title={qrCodeDataUrl ? "Bayar dengan QRIS" : "Selesaikan pembayaran"} subtitle={lanjutGateway.expiresAt ? `Bayar sebelum ${formatTanggal(lanjutGateway.expiresAt)}` : undefined} />
                <div className="space-y-4 px-4 py-5 sm:px-5">
                  {lanjutGateway.amount != null && (
                    <div className="text-center">
                      <p className="text-sm text-sand-500">Jumlah yang harus dibayar</p>
                      <p className="mt-0.5 text-3xl font-extrabold tracking-tight tabular-nums text-sand-900">{formatRupiah(lanjutGateway.amount)}</p>
                    </div>
                  )}
                  {qrCodeDataUrl && (
                    <div className="flex flex-col items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element -- generated data URI, not an optimizable remote asset */}
                      <img src={qrCodeDataUrl} alt="Kode QRIS untuk pembayaran" width={240} height={240} className="h-60 w-60 rounded-2xl border border-sand-200 bg-white p-2" />
                      <p className="max-w-xs text-center text-sm leading-6 text-sand-600">Pindai lewat aplikasi bank atau e-wallet. Membayar dari HP yang sama? Simpan gambar layar, lalu unggah di aplikasi tersebut.</p>
                    </div>
                  )}
                  {lanjutGateway.vaNumber && (
                    <div className="flex items-center gap-3 rounded-xl border border-sand-200 bg-cream-soft p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-sand-600">Nomor {paymentMethodLabel(gatewayPendingMethod) ?? "Virtual Account"}</p>
                        <p className="break-all text-lg font-extrabold tabular-nums text-sand-900">{lanjutGateway.vaNumber}</p>
                      </div>
                      <CopyButton text={lanjutGateway.vaNumber} />
                    </div>
                  )}
                  {lanjutGateway.paymentUrl && (
                    <a href={lanjutGateway.paymentUrl} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-brand hover:bg-brand-700">Lanjutkan pembayaran</a>
                  )}
                  {order.manualTransfer && <p className="text-center text-sm text-sand-500">Transfer manual bisa dipilih setelah tagihan ini kedaluwarsa, supaya Anda tidak membayar dua kali.</p>}
                </div>
                <PaymentStatusRefresh pending={hasPendingGateway} />
              </Card>
            )}

            {bisaLunasSebagian && (
              <Card id="bayar" className="scroll-mt-6 lg:scroll-mt-24">
                <CardHeader title="Bayar pelunasan" subtitle={order.items.length > 1 ? "Bisa dilunasi sekaligus atau per produk." : undefined} />
                <div className="space-y-5 px-4 py-5 sm:px-5">
                  {campaign.deskripsiPelunasan && (
                    <div className="min-w-0 overflow-hidden rounded-xl border border-sand-200 bg-cream-soft p-4 text-sm"><RichText html={campaign.deskripsiPelunasan} className="break-words" /></div>
                  )}
                  <PortalSettlementForm
                    token={token}
                    items={order.items}
                    unsettledItemIds={order.settlement.unsettledItemIds}
                    pendingItemIds={order.settlement.pendingItemIds}
                    gatewayAvailable={Boolean(order.gatewayEnabled)}
                    manualTransfer={order.manualTransfer}
                    manualTransfers={order.manualTransfers}
                    shopeeEnabled={Boolean(campaign.linkCheckoutShopee && campaign.nominalCheckoutShopee)}
                    linkCheckoutShopee={campaign.linkCheckoutShopee}
                  />
                </div>
              </Card>
            )}

            {bisaBayarTahapIni && (
              <Card id="bayar" className="scroll-mt-6 lg:scroll-mt-24">
                <CardHeader title={hasDownPayment && !isPelunasan ? "Bayar DP" : "Bayar pesanan"} />
                <div className="px-4 py-5 sm:px-5">
                  <PortalPaymentForm
                    token={token}
                    amountDue={paymentDue}
                    amountLabel={dueLabel}
                    initialPaymentChannel={order.paymentChannel}
                    lockInitialChannel={order.paymentChannel === "MANUAL_TRANSFER" && order.payments.length === 0}
                    gatewayAvailable={Boolean(order.gatewayEnabled)}
                    manualTransfer={order.manualTransfer}
                    manualTransfers={order.manualTransfers}
                    resumePayment={payment === "1"}
                  />
                </div>
              </Card>
            )}

          </div>

          <aside className="min-w-0 space-y-5 lg:sticky lg:top-[5.5rem]">
            <Card>
              <CardHeader title="Pesanan Anda" />
              <ul className="divide-y divide-sand-100">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-3 px-4 py-3.5 text-sm sm:px-5">
                    {item.variant.gambarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.variant.gambarUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-sand-100 object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="bag" className="h-4 w-4" /></span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-bold text-sand-900">{item.variant.namaVarian}</p>
                      <p className="text-sand-500">{[item.warna, item.ukuran].filter(Boolean).join(", ")}{(item.warna || item.ukuran) && " · "}{item.jumlah} × {formatRupiah(item.hargaSebelumPromo ?? item.hargaSaatPesan)}</p>
                    </div>
                    <span className="shrink-0 tabular-nums text-sand-900">{formatRupiah(Number(item.hargaSebelumPromo ?? item.hargaSaatPesan) * item.jumlah)}</span>
                  </li>
                ))}
              </ul>
              <dl className="space-y-2 border-t border-sand-100 px-4 py-4 text-sm sm:px-5">
                {order.promotion && <SummaryRow label={appliedDiscountName(order.promotion.name)} value={`−${formatRupiah(order.promotion.discountTotal)}`} />}
                <SummaryRow label="Total pesanan" value={formatRupiah(billing.total)} />
                {paidHere > 0 && <SummaryRow label="Sudah dibayar" value={`−${formatRupiah(paidHere)}`} />}
                {shopeeTotal > 0 && <SummaryRow label="Dibayar di Shopee" value={`−${formatRupiah(shopeeTotal)}`} />}
                <div className="flex items-baseline justify-between gap-4 border-t border-sand-100 pt-3">
                  <dt className="font-bold text-sand-900">Sisa tagihan</dt>
                  <dd className="text-lg font-extrabold tabular-nums text-sand-900">{billing.sisa > 0 ? formatRupiah(billing.sisa) : "Lunas"}</dd>
                </div>
              </dl>
            </Card>

            {order.metodePengiriman && (
              <Card>
                <CardHeader title="Pengiriman" />
                <div className="space-y-1.5 px-4 py-4 text-sm sm:px-5">
                  <p className="font-bold text-sand-900">{METODE_PENGIRIMAN_LABEL[order.metodePengiriman]}</p>
                  {order.metodePengiriman === "EKSPEDISI" && order.alamatPengiriman && <p className="whitespace-pre-wrap leading-6 text-sand-600">{order.alamatPengiriman}</p>}
                  {order.metodePengiriman === "SHOPEE" && campaign.linkCheckoutShopee && (
                    <>
                      <p className="leading-6 text-sand-600">Checkout juga di Shopee supaya pesanan bisa dikirim.</p>
                      <a href={campaign.linkCheckoutShopee} target="_blank" rel="noopener noreferrer" className="inline-block font-bold text-brand-700 hover:text-brand-900">Buka Shopee</a>
                    </>
                  )}
                </div>
              </Card>
            )}

            {canChat(order.seller, session?.role) && (
              <Card className="p-4 sm:p-5">
                <h2 className="font-extrabold text-sand-900">Ada pertanyaan soal pesanan ini?</h2>
                <p className="mt-0.5 text-sm text-sand-500">Hubungi {order.seller.businessName}.</p>
                <ChatButtons store={order.seller} topic={{ type: "order", id: order.id, name: campaign.namaProduk }} role={session?.role} className="mt-3" />
              </Card>
            )}

            {history.length > 0 && (
              <Card>
                <CardHeader title="Riwayat pembayaran" />
                <ul className="divide-y divide-sand-100">
                  {history.map((item) => {
                    const status = PAYMENT_STATUS[item.status] ?? { label: item.status, tone: "muted" as const };
                    return (
                      <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                        <div className="min-w-0">
                          <p className="font-bold text-sand-900">{item.title}</p>
                          <p className="text-xs leading-5 text-sand-500">{item.detail}</p>
                          {item.deadline && <p className="text-xs leading-5 text-sand-500">Bayar sebelum {formatTanggal(item.deadline)}</p>}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1"><strong className="tabular-nums text-sand-900">{formatRupiah(item.amount)}</strong><Pill tone={status.tone}>{status.label}</Pill></div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </aside>
        </div>

        <p className="text-sm leading-6 text-sand-500">
          Link halaman ini khusus untuk pesanan Anda, jadi jangan dibagikan.
          {!session && <> Punya akun? <Link href="/account" className="font-bold text-brand-700 hover:text-brand-900">Lihat semua pesanan</Link>.</>}
        </p>
      </main>

      {adaTagihan && (
        <MobileActionBar
          label={lanjutGateway ? "Menunggu pembayaran" : dueLabel}
          value={formatRupiah(tagihanAktif)}
          action={lanjutGateway ? "Lihat cara bayar" : "Bayar"}
          targetId="bayar"
        />
      )}
      <PublicFooter />
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-baseline justify-between gap-4"><dt className="text-sand-600">{label}</dt><dd className="font-bold tabular-nums text-sand-900">{value}</dd></div>;
}
