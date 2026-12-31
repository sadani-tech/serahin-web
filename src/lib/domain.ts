import {
  CampaignStatus,
  MetodePengiriman,
  OrderStatus,
  PaymentChannel,
  PaymentType,
  PaymentVerification,
  OrderProgressStatus,
  OrderPaymentStatus,
  PaymentScheme,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Status Kampanye (FR-1.4): Dibuka → Ditutup → Produksi → Siap Kirim → Selesai
// ---------------------------------------------------------------------------

export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = {
  DRAFT: "Draf",
  OPEN: "Dibuka",
  CLOSED: "Ditutup",
  PRODUKSI: "Produksi",
  SIAP_KIRIM: "Siap Kirim",
  SELESAI: "Selesai",
};

/**
 * Urutan linear status kampanye untuk validasi & tampilan progress. DRAFT
 * sengaja TIDAK dimasukkan (v2.3.9 FR-42.15) — status awal otomatis sebelum
 * Produk ditambahkan, bukan target yang bisa dipilih manual.
 */
export const CAMPAIGN_STATUS_ORDER: CampaignStatus[] = [
  "OPEN",
  "CLOSED",
  "PRODUKSI",
  "SIAP_KIRIM",
  "SELESAI",
];

export const CAMPAIGN_STATUS_BADGE: Record<CampaignStatus, string> = {
  DRAFT: "bg-sand-100 text-sand-600 ring-sand-500/25",
  OPEN: "bg-brand-100 text-brand-800 ring-brand-600/25",
  CLOSED: "bg-sun-100 text-sun-800 ring-sun-600/25",
  PRODUKSI: "bg-accent-500 text-sand-900 ring-accent-600/30",
  SIAP_KIRIM: "bg-sun-400 text-sand-900 ring-sun-600/30",
  SELESAI: "bg-brand-800 text-brand-50 ring-brand-900/30",
};

/** Kampanye menolak pesanan baru mulai status CLOSED ke atas (FR-1.6). */
export function campaignMenerimaPesanan(status: CampaignStatus): boolean {
  return status === "OPEN";
}

// ---------------------------------------------------------------------------
// Status Pesanan (FR-2.3)
// ---------------------------------------------------------------------------

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  BARU_MASUK: "Baru Masuk",
  MENUNGGU_DP: "Menunggu DP",
  DP_DITERIMA: "DP Diterima",
  LUNAS: "Lunas",
  PRODUKSI: "Produksi",
  SIAP_KIRIM: "Siap Kirim",
  DIKIRIM: "Dikirim",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
  DITOLAK: "Ditolak",
};

// Alur status normal setelah verifikasi (BARU_MASUK di luar alur ini).
export const ORDER_STATUS_ORDER: OrderStatus[] = [
  "MENUNGGU_DP",
  "DP_DITERIMA",
  "LUNAS",
  "PRODUKSI",
  "SIAP_KIRIM",
  "DIKIRIM",
  "SELESAI",
];

export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  BARU_MASUK: "bg-sun-100 text-sun-800 ring-sun-600/25",
  MENUNGGU_DP: "bg-rose-100 text-rose-800 ring-rose-600/25",
  DP_DITERIMA: "bg-accent-100 text-accent-800 ring-accent-600/25",
  LUNAS: "bg-brand-100 text-brand-800 ring-brand-600/25",
  PRODUKSI: "bg-accent-500 text-sand-900 ring-accent-600/30",
  SIAP_KIRIM: "bg-sun-400 text-sand-900 ring-sun-600/30",
  DIKIRIM: "bg-brand-500 text-white ring-brand-700/30",
  SELESAI: "bg-brand-800 text-brand-50 ring-brand-900/30",
  DIBATALKAN: "bg-sand-200 text-sand-600 ring-sand-500/25 line-through",
  DITOLAK: "bg-sand-200 text-sand-600 ring-sand-500/25 line-through",
};

/**
 * Status yang TIDAK menempati kuota (pesanan tidak aktif).
 * BARU_MASUK tetap menempati kuota (reservasi, v1.2 FR-1.4).
 */
export const ORDER_STATUS_NONAKTIF: OrderStatus[] = ["DIBATALKAN", "DITOLAK"];

// Dipakai Seller, Admin, dan Buyer supaya satu status selalu berbunyi sama.
export const ORDER_PROGRESS_LABEL: Record<OrderProgressStatus, string> = {
  OPEN: "PO Dibuka",
  CLOSED: "PO Ditutup",
  PRODUCTION: "Produksi",
  SHIPMENT: "Pengiriman",
  PACKING: "Siap Kirim",
  DELIVERED: "Terkirim",
  COMPLETED: "Selesai",
  SUPPLIER_PROCESSING: "Diproses Supplier",
  INTERNATIONAL_TRANSIT: "Transit Internasional",
  ARRIVED_INDONESIA: "Tiba di Indonesia",
  QUALITY_CHECK: "Pemeriksaan Kualitas",
  READY_TO_SHIP: "Siap Dikirim",
  SHIPPED: "Dikirim",
  CANCELLED: "Dibatalkan",
  REJECTED: "Ditolak",
};

export const ORDER_PROGRESS_OPTIONS: OrderProgressStatus[] = [
  "OPEN", "CLOSED", "PRODUCTION", "SUPPLIER_PROCESSING",
  "INTERNATIONAL_TRANSIT", "ARRIVED_INDONESIA", "QUALITY_CHECK",
  "PACKING", "READY_TO_SHIP", "SHIPMENT", "SHIPPED", "DELIVERED", "COMPLETED",
];

export const ORDER_PAYMENT_LABEL: Record<OrderPaymentStatus, string> = {
  UNPAID: "Belum Bayar",
  DOWN_PAYMENT: "DP Diterima",
  PAID: "Lunas",
};

/** Pesanan dianggap aktif (menempati kuota) selama bukan dibatalkan/ditolak. */
export function orderAktif(status: OrderStatus): boolean {
  return !ORDER_STATUS_NONAKTIF.includes(status);
}

// ---------------------------------------------------------------------------
// Pembayaran (FR-3.x)
// ---------------------------------------------------------------------------

export const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  DP: "DP",
  PELUNASAN: "Pelunasan",
  LUNAS: "Bayar Lunas",
};

export const PAYMENT_VERIFICATION_LABEL: Record<PaymentVerification, string> = {
  MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
  TERVERIFIKASI: "Terverifikasi",
  DITOLAK: "Ditolak",
  KEDALUWARSA: "Kedaluwarsa",
};

export const PAYMENT_VERIFICATION_BADGE: Record<PaymentVerification, string> = {
  MENUNGGU_VERIFIKASI: "bg-sun-100 text-sun-800 ring-sun-600/25",
  TERVERIFIKASI: "bg-brand-100 text-brand-800 ring-brand-600/25",
  DITOLAK: "bg-rose-100 text-rose-800 ring-rose-600/25",
  KEDALUWARSA: "bg-sand-200 text-sand-600 ring-sand-500/25",
};

// v2.1 — kanal pembayaran.
export const PAYMENT_CHANNEL_LABEL: Record<PaymentChannel, string> = {
  MANUAL_TRANSFER: "Transfer Manual",
  GATEWAY: "Pembayaran Otomatis",
};

export const PAYMENT_SCHEME_LABEL: Record<PaymentScheme, string> = {
  DP_PELUNASAN: "DP + Pelunasan",
  LUNAS: "Lunas Langsung",
};

// ---------------------------------------------------------------------------
// Metode Pengiriman (v1.8) — pilihan pembeli saat pelunasan
// ---------------------------------------------------------------------------

export const METODE_PENGIRIMAN_LABEL: Record<MetodePengiriman, string> = {
  SHOPEE: "Checkout Shopee",
  EKSPEDISI: "Dikirim ekspedisi",
};

export function badge(base: string): string {
  return `inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold leading-4 ${base}`;
}

/** Warna progres pesanan: berjalan, siap, selesai, batal. */
export function orderProgressTone(status: string): "default" | "good" | "warn" | "info" | "muted" {
  if (status === "CANCELLED" || status === "REJECTED") return "muted";
  if (status === "DELIVERED" || status === "COMPLETED") return "good";
  if (status === "PACKING" || status === "READY_TO_SHIP" || status === "SHIPPED" || status === "SHIPMENT") return "warn";
  if (status === "OPEN" || status === "CLOSED") return "default";
  return "info";
}

export function orderPaymentTone(status: string): "default" | "good" | "warn" | "danger" {
  return status === "PAID" ? "good" : status === "DOWN_PAYMENT" ? "warn" : "danger";
}

/** Status toko Seller. */
export const SELLER_STATUS: Record<string, { label: string; tone: "good" | "warn" | "danger" }> = {
  PENDING_APPROVAL: { label: "Menunggu persetujuan", tone: "warn" },
  ACTIVE: { label: "Aktif", tone: "good" },
  REJECTED: { label: "Ditolak", tone: "danger" },
  SUSPENDED: { label: "Ditangguhkan", tone: "danger" },
};

/** Status tagihan dari penyedia pembayaran otomatis. */
export const GATEWAY_STATUS: Record<string, string> = {
  CREATED: "Menunggu dibayar",
  PENDING: "Menunggu dibayar",
  PAID: "Sudah dibayar",
  EXPIRED: "Kedaluwarsa",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
};

/**
 * Tahap di timeline Batch PO. PACKING ditulis "Siap Kirim" supaya sama dengan
 * CAMPAIGN_STATUS_LABEL.SIAP_KIRIM, yang mencatat entri ini otomatis.
 */
export const MILESTONE_LABEL: Record<string, string> = {
  OPEN: "PO Dibuka",
  CLOSED: "PO Ditutup",
  PRODUCTION: "Produksi",
  SHIPMENT: "Pengiriman",
  PACKING: "Siap Kirim",
  DELIVERED: "Sudah Diterima",
  COMPLETED: "Selesai",
};

/** Status pesanan V2 dari API Admin dan filter Batch PO. */
export const COMMERCE_ORDER_STATUS: Record<string, string> = {
  SUBMITTED: "Baru Masuk",
  AWAITING_DOWN_PAYMENT: "Menunggu DP",
  DOWN_PAYMENT_RECEIVED: "DP Diterima",
  PAID: "Lunas",
  IN_PRODUCTION: "Produksi",
  READY_TO_SHIP: "Siap Kirim",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  REJECTED: "Ditolak",
};

/** Status Batch PO V2 dari API Admin. */
export const SALES_EVENT_STATUS: Record<string, string> = {
  DRAFT: "Draf",
  SCHEDULED: "Terjadwal",
  OPEN: "Dibuka",
  CLOSED: "Ditutup",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

/** Status pembayaran beberapa pesanan sekaligus milik Buyer. */
export const CHECKOUT_GROUP_STATUS = {
  AWAITING_PAYMENT: { label: "Belum dibayar", tone: "warn" },
  PENDING_VERIFICATION: { label: "Diperiksa Seller", tone: "default" },
  PAID: { label: "Lunas", tone: "good" },
  REJECTED: { label: "Bukti ditolak", tone: "danger" },
  CANCELLED: { label: "Dibatalkan", tone: "muted" },
} as const;
