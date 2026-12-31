import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { CampaignBadge } from "@/components/badges";
import { RichText } from "@/components/RichText";
import { Collapsible } from "@/components/Collapsible";
import { FilterBar } from "@/components/FilterBar";
import { MoreMenu } from "@/components/MoreMenu";
import { DataTable, PageHeader, PageIcon, Pill, Tabs, TaskList } from "@/components/page";
import { Pagination } from "@/components/Pagination";
import { QuotaBar } from "@/components/QuotaBar";
import { Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import { formatRupiah, formatWaktu } from "@/lib/format";
import {
  COMMERCE_ORDER_STATUS,
  MILESTONE_LABEL,
  ORDER_PROGRESS_LABEL,
  PAYMENT_SCHEME_LABEL,
} from "@/lib/domain";
import {
  computeVendorStats,
  ratingStars,
  KETEPATAN_LABEL,
  KUALITAS_LABEL,
} from "@/lib/vendor";
import type {
  OrderStatus,
  CampaignStatus,
  PaymentScheme,
  DpTipe,
  KetepatanWaktu,
  KesesuaianKualitas,
} from "@/lib/types";
import type { EvalInput } from "@/lib/vendor";
import { StatusControl } from "./StatusControl";
import { DuplicatePreorderButton } from "./DuplicatePreorderButton";
import { TimelineForm } from "./TimelineForm";
import { FormPublikControl } from "./FormPublikControl";
import { EvaluationForm } from "./EvaluationForm";
import { OrderBulkTable, type OrderRow } from "@/components/OrderBulkTable";
import { getSession } from "@/lib/session";
import { removeOrder } from "../../management-actions";
import { ProductDeleteButton } from "./ProductDeleteButton";
import { TimelineDeleteButton } from "./TimelineDeleteButton";
import { ProductThumb } from "@/components/ProductThumb";
import { ProductModal } from "./ProductModal";
import { createPreorderProduct, updatePreorderProduct } from "../actions";
import { promoText, type PromoRule } from "@/lib/quantity-promo";
import type { VariantImages } from "@/lib/variant-images";

export const dynamic = "force-dynamic";

type Tab = "info" | "produk" | "pesanan" | "timeline";

type CampaignDetail = {
  namaProduk: string;
  status: CampaignStatus;
  harga: string;
  promotion: { id: string; name: string; promoMinQuantity: number | null; promoRules?: PromoRule[]; promoDiscountPerUnit: string; isActive: boolean } | null;
  hpp: string | null;
  paymentScheme: PaymentScheme;
  dpTipe: DpTipe | null;
  dpPercent: number | null;
  dpNominal: string | null;
  tanggalBuka: string;
  tanggalTutup: string;
  estimasiProduksi: string | null;
  estimasiKirim: string | null;
  deadlinePelunasan: string | null;
  deskripsi: string | null;
  formToken: string;
  formAktif: boolean;
  productCount: number;
  activeProductCount: number;
  orderableProductCount: number;
  needsProducts: boolean;
  productWarning: string;
  needsBankAccount: boolean;
  orderCount: number;
  variants: {
    id: string;
    namaVarian: string;
    kuotaMaks: number;
    harga: string;
    hargaPerluTinjau: boolean;
    terisi: number;
    sisa: number;
    vendor: { id: string; nama: string } | null;
  }[];
  timelineEntries: {
    id: string;
    judulUpdate: string;
    catatan: string | null;
    otomatis: boolean;
    createdAt: string;
    dibuatOleh: { name: string } | null;
    milestoneCode: string | null;
  }[];
  orders: never[];
  vendors: { id: string; nama: string; evaluations: EvalInput[] }[];
  evaluations: {
    vendorId: string;
    ketepatanWaktu: KetepatanWaktu;
    jumlahHariTelat: number | null;
    kesesuaianKualitas: KesesuaianKualitas;
    rating: number;
    catatan: string | null;
  }[];
};

type CampaignOrderEnvelope = {
  data: Array<{
    id: string;
    namaPembeli: string;
    kontak: string;
    status: OrderStatus;
    orderProgressStatus: OrderRow["orderProgressStatus"];
    paymentProgressStatus: OrderRow["paymentProgressStatus"];
    hargaReseller?: boolean;
    createdAt: string;
    items: Array<{ variantId: string; namaVarian: string; jumlah: number }>;
    billing: { total: number; dibayar: number; menunggu: number; sisa: number };
    paymentStatus: string;
    shipment: {
      method: "SHOPEE" | "COURIER";
      label: string;
      courier: string | null;
      trackingNumber: string | null;
    } | null;
  }>;
  meta: { page: number; limit: number; total: number; totalPages: number };
  filters: {
    variants: Array<{ id: string; name: string }>;
    shippingMethods: string[];
  };
};

type ProductRow = {
  id: string;
  namaVarian: string;
  harga: string;
  hpp?: string | null;
  hargaReseller?: string | null;
  kuotaMaks: number;
  terisi: number;
  gambarUrl: string | null;
  kategori: string | null;
  label: string | null;
  vendor: { id: string; nama: string } | null;
  isActive: boolean;
  images?: string[];
  warna?: string[];
  gambarWarna?: VariantImages;
  dipakaiBatchLain?: number;
  ukuran?: string | null;
  ukuranPilihan?: string[];
  material?: string | null;
  sku?: string | null;
  deskripsi?: string | null;
  // DP kustom Produk (v2.3.7 §3.18) — null berarti ikuti DP Batch PO.
  dpTipe: DpTipe | null;
  dpPercent: number | null;
  dpNominal: string | null;
  dpEfektif: {
    sumber: "PRODUK" | "PREORDER";
    tipe: DpTipe;
    percent: number | null;
    nominal: string | null;
  };
};

type ProductPage = {
  data: ProductRow[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    q?: string;
    status?: string;
    productStatus?: string;
    payment?: string;
    variant?: string;
    shipping?: string;
    page?: string;
    limit?: string;
    created?: string;
    sort?: string;
    order?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await getSession();
  const tab: Tab = (
    ["info", "produk", "pesanan", "timeline"].includes(sp.tab ?? "")
      ? sp.tab
      : "info"
  ) as Tab;

  let campaign: CampaignDetail;
  try {
    campaign = await api.get<CampaignDetail>(`/pre-orders/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const productPage = Math.max(1, Number(sp.page ?? 1) || 1);
  const productSort = ["name", "kategori", "harga", "kuota", "vendor", "status"].includes(sp.sort ?? "") ? sp.sort : undefined;
  const productOrder = sp.order === "desc" ? "desc" : "asc";
  const products =
    tab === "produk"
      ? await api.get<ProductPage>(`/pre-orders/${id}/products`, {
          page: productPage,
          limit: 10,
          q: sp.q,
          status: sp.productStatus,
          sort: productSort,
          order: productSort ? productOrder : undefined,
        })
      : null;

  // DP Batch PO — dipakai sebagai referensi "ikuti Batch PO" pada form dan
  // badge DP kustom Produk (v2.3.7 §3.18).
  const campaignDp = {
    paymentScheme: campaign.paymentScheme,
    dpTipe: campaign.dpTipe,
    dpPercent: campaign.dpPercent,
    dpNominal: campaign.dpNominal,
  };

  // Kuota terisi per varian (item pesanan aktif) — v1.5.
  const kuotaTotal = campaign.variants.reduce((s, v) => s + v.kuotaMaks, 0);
  const kuotaTerisi = campaign.variants.reduce(
    (s, v) => s + (v.terisi ?? 0),
    0,
  );
  const requestedPage = Math.max(1, Number(sp.page) || 1);
  const requestedLimit = [10, 25, 50, 100].includes(Number(sp.limit))
    ? Number(sp.limit)
    : 25;
  const ordersEnvelope =
    tab === "pesanan"
      ? await api.get<CampaignOrderEnvelope>(`/pre-orders/${id}/orders`, {
          page: requestedPage,
          limit: requestedLimit,
          search: sp.q,
          orderStatus: sp.status,
          paymentStatus: sp.payment,
          variantId: sp.variant,
          shippingMethod: sp.shipping,
        })
      : null;
  const orders = ordersEnvelope?.data ?? [];

  // Baris pesanan siap-render untuk tabel bulk (billing dihitung di server).
  const orderRows: OrderRow[] = orders.map((o) => ({
    id: o.id,
    namaPembeli: o.namaPembeli,
    kontak: o.kontak,
    varianLabel:
      o.items.length === 1 ? o.items[0].namaVarian : `${o.items.length} varian`,
    totalQty: o.items.reduce((s, it) => s + it.jumlah, 0),
    status: o.status,
    orderProgressStatus: o.orderProgressStatus,
    paymentProgressStatus: o.paymentProgressStatus,
    hargaReseller: !!o.hargaReseller,
    sisa: o.billing.sisa,
    aktif: !["DIBATALKAN", "DITOLAK"].includes(o.status),
    shipment: o.shipment,
    createdAt: o.createdAt,
  }));

  const deadlineLewat =
    !!campaign.deadlinePelunasan &&
    // eslint-disable-next-line react-hooks/purity -- server render needs a request-time deadline comparison
    new Date(campaign.deadlinePelunasan).getTime() < Date.now();

  const tabHref = (t: Tab) => `/pre-orders/${id}?tab=${t}`;

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/pre-orders", label: "Pre-Order" }}
        title={campaign.namaProduk}
        badge={<CampaignBadge status={campaign.status} />}
        description={<>{formatRupiah(campaign.harga)} per unit · {PAYMENT_SCHEME_LABEL[campaign.paymentScheme]}{dpLabel(campaign) ? ` (${dpLabel(campaign)})` : ""}</>}
        actions={<>
          <MoreMenu>
            <Link href={`/import/pre-orders/${id}`}>Impor pesanan</Link>
            <DuplicatePreorderButton campaignId={id} />
          </MoreMenu>
          <LinkButton href={`/pre-orders/${id}/edit`} variant="secondary">Ubah</LinkButton>
          <LinkButton href={`/pre-orders/${id}/pesanan/baru`}>+ Tambah pesanan</LinkButton>
        </>}
      />

      {(campaign.needsProducts || campaign.needsBankAccount) && (
        <TaskList
          title="Lengkapi dulu"
          doneTitle=""
          tasks={[
            ...(campaign.needsProducts ? [{ key: "produk", icon: "box" as const, title: campaign.productWarning, description: "Tambahkan produk sebelum membuka pemesanan.", href: `/pre-orders/${id}?tab=produk`, cta: "Tambah produk" }] : []),
            ...(campaign.needsBankAccount ? [{ key: "rekening", icon: "wallet" as const, title: "Rekening utama belum diatur", description: "Pembeli yang transfer manual tidak melihat tujuan pembayaran.", href: "/rekening", cta: "Atur rekening" }] : []),
          ]}
        />
      )}

      <Tabs quiet label="Bagian Batch PO" items={([
        ["info", "Ringkasan"],
        ["pesanan", "Pesanan", campaign.orderCount],
        ["produk", "Produk", campaign.productCount],
        ["timeline", "Timeline", campaign.timelineEntries.length],
      ] as [Tab, string, number?][]).map(([t, label, count]) => ({ href: tabHref(t), label, count, active: tab === t }))} />

      {tab === "info" && (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Card className="p-4 sm:p-5">
              <h2 className="text-base font-extrabold text-sand-900">Kuota terisi</h2>
              <div className="mt-2"><QuotaBar filled={kuotaTerisi} quota={kuotaTotal} /></div>
              {campaign.variants.length > 0 && (
                <ul className="mt-4 max-h-96 divide-y divide-sand-100 overflow-y-auto border-t border-sand-100">
                  {campaign.variants.map((v) => (
                    <li key={v.id} className="grid grid-cols-[minmax(0,1fr)_9rem] items-center gap-4 py-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-sand-900">{v.namaVarian}</p>
                        <p className="text-xs text-sand-500">{formatRupiah(v.harga)}{v.hargaPerluTinjau && <b className="text-accent-700"> · harga hasil pindahan data, periksa lagi</b>}</p>
                      </div>
                      <QuotaBar filled={v.terisi ?? 0} quota={v.kuotaMaks} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Jadwal dan ketentuan" />
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-4 py-4 text-sm sm:px-5">
                <Info label="PO dibuka" value={formatWaktu(campaign.tanggalBuka)} />
                <Info label="PO ditutup" value={formatWaktu(campaign.tanggalTutup)} />
                <Info label="Perkiraan produksi" value={formatWaktu(campaign.estimasiProduksi)} />
                <Info label="Perkiraan kirim" value={formatWaktu(campaign.estimasiKirim)} />
                <Info label="Batas pelunasan" value={<span className={deadlineLewat ? "font-bold text-rose-700" : ""}>{formatWaktu(campaign.deadlinePelunasan)}{deadlineLewat && " (sudah lewat)"}</span>} />
                {campaign.promotion && (
                  <Info label="Promo" value={<>
                    <b>{campaign.promotion.name}</b>{campaign.promotion.isActive ? "" : " (nonaktif)"}: {promoText(campaign.promotion)}
                    {session?.role === "SELLER" && <> <Link href="/seller/promotions" className="font-bold text-brand-700 hover:underline">Ubah</Link></>}
                  </>} />
                )}
                {campaign.deskripsi && <div className="col-span-2"><dt className="text-xs font-bold text-sand-500">Deskripsi</dt><dd className="mt-1 text-sand-700"><RichText html={campaign.deskripsi} /></dd></div>}
              </dl>
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="overflow-visible p-4 sm:p-5"><StatusControl campaignId={id} current={campaign.status} /></Card>
            <Card className="p-4 sm:p-5"><FormPublikControl campaignId={id} formToken={campaign.formToken} aktif={campaign.formAktif} bisaAktif={campaign.status === "OPEN"} /></Card>
            <Card className="p-4 sm:p-5">
              <h2 className="text-base font-extrabold text-sand-900">Vendor</h2>
              {campaign.vendors.length === 0 ? (
                <p className="mt-1 text-sm text-sand-500">Belum ada vendor. <Link href={`/pre-orders/${id}/edit`} className="font-bold text-brand-700 hover:underline">Pilih vendor</Link></p>
              ) : (
                <ul className="mt-2 divide-y divide-sand-100">
                  {campaign.vendors.map((vendor) => {
                    const evaluation = campaign.evaluations.find((item) => item.vendorId === vendor.id);
                    const items = campaign.variants.filter((variant) => variant.vendor?.id === vendor.id);
                    return (
                      <li key={vendor.id} className="py-3 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <Link href={`/vendor/${vendor.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{vendor.nama}</Link>
                          <span className="shrink-0 text-sm text-accent-600">{ratingStars(computeVendorStats(vendor.evaluations).avgRating)}</span>
                        </div>
                        {items.length > 0 && <p className="mt-0.5 text-xs text-sand-500">{items.map((variant) => variant.namaVarian).join(", ")}</p>}
                        {evaluation && <p className="mt-1 text-sm text-sand-600">{KETEPATAN_LABEL[evaluation.ketepatanWaktu]}, {KUALITAS_LABEL[evaluation.kesesuaianKualitas].toLowerCase()}</p>}
                        <div className="mt-2">
                          <Collapsible title={evaluation ? "Ubah penilaian" : "Beri penilaian"} defaultOpen={campaign.status === "SELESAI" && !evaluation}>
                            <EvaluationForm campaignId={id} vendorId={vendor.id} initial={evaluation} />
                          </Collapsible>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === "produk" && products && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-sand-500">Harga di sini adalah harga katalog sebelum promo.</p>
            <ProductModal campaignId={id} vendors={campaign.vendors} action={createPreorderProduct.bind(null, id)} submitLabel="Tambah Produk" triggerLabel="+ Tambah produk" campaignDp={campaignDp} />
          </div>
          <FilterBar fields={[
            { type: "search", name: "q", placeholder: "Nama, SKU, kategori, atau label" },
            { type: "select", name: "productStatus", label: "Status", all: "Semua status", options: [{ value: "ACTIVE", label: "Aktif" }, { value: "INACTIVE", label: "Nonaktif" }] },
            { type: "sort", name: "sort", orderName: "order", defaultValue: ":", options: [
              { value: ":", label: "Urutan awal" }, { value: "name:asc", label: "Nama A–Z" }, { value: "harga:asc", label: "Harga termurah" }, { value: "harga:desc", label: "Harga termahal" }, { value: "kategori:asc", label: "Kategori" }, { value: "vendor:asc", label: "Vendor" },
            ] },
          ]} />
          <Card>
            {products.data.length === 0 ? (
              sp.q || sp.productStatus
                ? <EmptyState title="Tidak ada produk yang cocok" description="Ubah kata kunci atau hapus filter." />
                : <EmptyState title="Belum ada produk" description="Tambahkan produk pertama supaya Batch PO bisa dibuka." />
            ) : (
              <DataTable
                rows={products.data}
                rowKey={(product) => product.id}
                columns={[
                  { key: "produk", header: "Produk", mobile: "title", cell: (product) => (
                    <div className="flex items-center gap-3">
                      {product.gambarUrl ? <ProductThumb src={product.gambarUrl} size={48} className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="box" /></span>}
                      <div className="min-w-0"><p className="font-bold text-sand-900">{product.namaVarian}</p><p className="text-xs text-sand-500">{[product.kategori, product.label, product.vendor?.nama].filter(Boolean).join(" · ")}</p></div>
                    </div>
                  ) },
                  { key: "harga", header: "Harga jual", align: "right", cell: (product) => <><b className="text-sand-900">{formatRupiah(product.harga)}</b>{product.hargaReseller != null && <span className="block text-xs text-sand-500">Reseller {formatRupiah(product.hargaReseller)}</span>}</> },
                  { key: "modal", header: "Harga modal", align: "right", cell: (product) => product.hpp != null ? formatRupiah(product.hpp) : <span className="text-xs font-bold text-accent-700">Belum diisi</span> },
                  ...(campaign.paymentScheme === "DP_PELUNASAN" ? [{ key: "dp", header: "DP", cell: (product: ProductRow) => <>{product.dpEfektif.tipe === "NOMINAL" ? formatRupiah(product.dpEfektif.nominal ?? "0") : `${product.dpEfektif.percent ?? 50}%`}{product.dpEfektif.sumber === "PRODUK" && <span className="block text-xs text-sand-500">khusus produk ini</span>}</> }] : []),
                  { key: "kuota", header: "Kuota terisi", className: "min-w-32", cell: (product) => <QuotaBar filled={product.terisi} quota={product.kuotaMaks} /> },
                  { key: "status", header: "Status", mobile: "aside", cell: (product) => <Pill tone={product.isActive ? "good" : "muted"}>{product.isActive ? "Aktif" : "Nonaktif"}</Pill> },
                  { key: "aksi", header: "Aksi", align: "right", mobile: "actions", cell: (product) => (
                    <div className="flex items-center justify-end gap-1">
                      <ProductModal campaignId={id} vendors={campaign.vendors} action={updatePreorderProduct.bind(null, id, product.id)} initial={product} submitLabel="Simpan Produk" triggerLabel="Ubah" campaignDp={campaignDp} />
                      <ProductDeleteButton campaignId={id} productId={product.id} terisi={product.terisi} />
                    </div>
                  ) },
                ]}
              />
            )}
          </Card>
          <Pagination meta={products.meta} unit="produk" />
        </>
      )}

      {tab === "pesanan" && ordersEnvelope && (
        <>
          <FilterBar fields={[
            { type: "search", name: "q", placeholder: "Nama, email, nomor pesanan, SKU, atau resi" },
            { type: "select", name: "status", label: "Status", all: "Semua status", options: Object.entries(COMMERCE_ORDER_STATUS).map(([value, label]) => ({ value, label })) },
            { type: "select", name: "payment", label: "Pembayaran", all: "Semua pembayaran", options: [{ value: "PENDING_VERIFICATION", label: "Menunggu verifikasi" }, { value: "VERIFIED", label: "Terverifikasi" }, { value: "REJECTED", label: "Ditolak" }] },
            { type: "select", name: "variant", label: "Produk", all: "Semua produk", options: campaign.variants.map((v) => ({ value: v.id, label: v.namaVarian })) },
            { type: "select", name: "shipping", label: "Pengiriman", all: "Semua pengiriman", options: [{ value: "SHOPEE", label: "Shopee" }, { value: "COURIER", label: "Ekspedisi" }, { value: "NONE", label: "Belum dipilih" }] },
          ]} />
          <Card>
            {orders.length === 0 ? (
              sp.q || sp.status || sp.payment || sp.variant || sp.shipping
                ? <EmptyState title="Tidak ada pesanan yang cocok" description="Ubah kata kunci atau hapus filter." />
                : <EmptyState title="Belum ada pesanan" description="Bagikan link pemesanan, atau tambahkan pesanan sendiri." />
            ) : <OrderBulkTable campaignId={id} rows={orderRows} onDelete={session?.role === "ADMIN" ? removeOrder.bind(null, id) : undefined} />}
          </Card>
          <Pagination meta={ordersEnvelope.meta} unit="pesanan" />
        </>
      )}

      {tab === "timeline" && (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          <Card className="overflow-visible p-4 sm:p-5 lg:order-2">
            <h2 className="text-base font-extrabold text-sand-900">Tambah kabar</h2>
            <p className="mb-3 mt-0.5 text-sm text-sand-500">Beri tahu Buyer perkembangan pesanannya.</p>
            <TimelineForm campaignId={id} />
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader title="Riwayat kabar" subtitle="Terbaru di atas" />
            {campaign.timelineEntries.length === 0 ? <EmptyState title="Belum ada kabar" description="Kabar pertama biasanya saat produksi dimulai." /> : (
              <ol className="px-4 py-5 sm:px-5">
                {campaign.timelineEntries.map((e, index) => (
                  <li key={e.id} className="relative pb-6 pl-7 last:pb-0">
                    {index < campaign.timelineEntries.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[5px] top-3 w-0.5 bg-sand-200" />}
                    <span aria-hidden="true" className={`absolute left-0 top-1.5 h-3 w-3 rounded-full ${index === 0 ? "bg-brand-600 ring-4 ring-brand-100" : "bg-sand-300"}`} />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-sand-900">{e.judulUpdate}</p>
                        <p className="text-xs text-sand-500">{formatWaktu(e.createdAt)}{e.milestoneCode ? ` · ${MILESTONE_LABEL[e.milestoneCode] ?? ORDER_PROGRESS_LABEL[e.milestoneCode as keyof typeof ORDER_PROGRESS_LABEL] ?? e.milestoneCode}` : ""}{e.otomatis ? " · otomatis" : e.dibuatOleh?.name ? ` · ${e.dibuatOleh.name}` : ""}</p>
                        {e.catatan && <p className="mt-1 whitespace-pre-wrap text-sm text-sand-700">{e.catatan}</p>}
                      </div>
                      <TimelineDeleteButton campaignId={id} entryId={e.id} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-bold text-sand-500">
        {label}
      </dt>
      <dd className="mt-0.5 text-sand-700">{value}</dd>
    </div>
  );
}

// Label DP sesuai tipe; nilai nominal selalu berlaku per unit produk.
function dpLabel(c: {
  paymentScheme: PaymentScheme;
  dpTipe: DpTipe | null;
  dpPercent: number | null;
  dpNominal: string | null;
}): string | null {
  if (c.paymentScheme !== "DP_PELUNASAN") return null;
  if (c.dpTipe === "NOMINAL") {
    return c.dpNominal != null
      ? `DP ${formatRupiah(c.dpNominal)} / unit`
      : null;
  }
  return c.dpPercent != null ? `DP ${c.dpPercent}%` : null;
}
