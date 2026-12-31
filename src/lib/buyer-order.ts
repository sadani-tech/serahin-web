import { formatRupiah } from "@/lib/format";

export type BuyerBilling = {
  total: number;
  downPaymentRequired: number;
  downPaymentVerified: number;
  paid: number;
  pending: number;
  remaining: number;
};

export type BuyerStep = {
  /** pay: ada tagihan. wait: menunggu pihak lain. track: lihat resi. none: tidak ada yang perlu dilakukan. */
  kind: "pay" | "wait" | "track" | "none";
  tone: "warn" | "danger" | "default" | "good";
  title: string;
  description?: string;
  cta?: string;
  /** Nominal yang ditagih pada langkah ini. */
  amount: number;
  amountLabel: string;
};

/** Langkah berikutnya untuk Buyer. Satu sumber untuk daftar pesanan dan halaman detail. */
export function buyerStep(order: { nextAction: string; rejectionReason: string | null; billing: BuyerBilling }): BuyerStep {
  const { billing } = order;
  // Batch PO bayar penuh tidak punya DP: "DP" yang diminta sama dengan total pesanan.
  const hasDownPayment = billing.downPaymentRequired < billing.total;
  const awaitingDownPayment = hasDownPayment && billing.downPaymentVerified < billing.downPaymentRequired;
  const amount = awaitingDownPayment ? billing.downPaymentRequired - billing.downPaymentVerified : billing.remaining;
  const amountLabel = awaitingDownPayment ? "DP yang harus dibayar" : hasDownPayment ? "Sisa pelunasan" : "Total tagihan";
  const base = { amount, amountLabel };
  switch (order.nextAction) {
    case "PAY_DOWN_PAYMENT":
      return { ...base, kind: "pay", tone: "warn", title: hasDownPayment ? "Bayar DP" : "Bayar pesanan", cta: hasDownPayment ? "Bayar DP" : "Bayar" };
    case "PAY_SETTLEMENT":
      return { ...base, kind: "pay", tone: "warn", title: "Bayar pelunasan", description: "DP sudah diterima. Bayar sisanya supaya pesanan bisa dikirim.", cta: "Bayar pelunasan" };
    case "REUPLOAD_PAYMENT":
      return { ...base, kind: "pay", tone: "danger", title: "Pembayaran ditolak", description: order.rejectionReason ? `Alasan Seller: ${order.rejectionReason}` : "Periksa lagi bukti pembayaran Anda, lalu kirim ulang.", cta: "Bayar ulang" };
    case "WAIT_VERIFICATION":
      return { ...base, kind: "wait", tone: "default", title: "Pembayaran sedang diperiksa", description: `Seller sedang memeriksa ${formatRupiah(billing.pending)}. Anda tidak perlu melakukan apa pun.` };
    case "COMPLETE_SHIPPING":
      return { ...base, kind: "wait", tone: "default", title: "Alamat pengiriman belum tercatat", description: "Pesanan sudah lunas. Kirim alamat lengkap Anda ke Seller supaya pesanan bisa dikirim." };
    case "TRACK_SHIPMENT":
      return { ...base, kind: "track", tone: "good", title: "Pesanan sedang dikirim", cta: "Lihat resi" };
    default:
      return { ...base, kind: "none", tone: "default", title: "" };
  }
}

const AFTER_SHIPPED = new Set(["SHIPMENT", "SHIPPED", "DELIVERED", "COMPLETED"]);

/**
 * Progres biasanya mengikuti Batch PO. Pesanan yang sudah dikirim atau selesai
 * bisa mendahului batch-nya, jadi statusnya sendiri yang dipakai.
 */
export function buyerProgress(order: { status: string; orderProgressStatus: string }): string {
  if (order.status === "COMPLETED" || order.status === "SELESAI") return "COMPLETED";
  if ((order.status === "SHIPPED" || order.status === "DIKIRIM") && !AFTER_SHIPPED.has(order.orderProgressStatus)) return "SHIPPED";
  return order.orderProgressStatus;
}
