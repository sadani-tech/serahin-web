import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import { Collapsible } from "@/components/Collapsible";
import { PageHeader, Stat, StatGrid } from "@/components/page";
import { CampaignBadge } from "@/components/badges";
import { formatTanggal, formatRupiah } from "@/lib/format";
import {
  computeVendorStats,
  ratingStars,
  KETEPATAN_LABEL,
  KUALITAS_LABEL,
  type EvalInput,
} from "@/lib/vendor";
import type {
  CampaignStatus,
  KesesuaianKualitas,
  KetepatanWaktu,
} from "@/lib/types";
import { VendorPaymentForm } from "./VendorPaymentForm";

export const dynamic = "force-dynamic";

type VendorDetail = {
  id: string;
  nama: string;
  kontak: string | null;
  spesialisasi: string | null;
  catatanUmum: string | null;
  pricelist: string | null;
  campaigns: {
    id: string;
    namaProduk: string;
    status: CampaignStatus;
    createdAt: string;
  }[];
  variants: {
    id: string;
    namaVarian: string;
    sku: string | null;
    kategori: string | null;
    campaign: { id: string; namaProduk: string };
  }[];
  evaluations: (EvalInput & {
    id: string;
    kesesuaianKualitas: KesesuaianKualitas;
    ketepatanWaktu: KetepatanWaktu;
    catatan: string | null;
    createdAt: string;
    campaign: { id: string; namaProduk: string };
  })[];
};

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let vendor: VendorDetail;
  try {
    vendor = await api.get<VendorDetail>(`/vendor/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const [outstanding, payments] = await Promise.all([
    api.get<{ tagihan: number; dibayar: number; utang: number }>(`/keuangan/vendor/${id}/utang`),
    api.get<{ id: string; amount: string; paidAt: string; notes: string | null; salesEventId: string }[]>(
      `/keuangan/vendor/${id}/payments`,
    ),
  ]);

  const stats = computeVendorStats(vendor.evaluations);

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/vendor", label: "Vendor" }}
        title={vendor.nama}
        description={[vendor.spesialisasi, vendor.kontak].filter(Boolean).join(" · ") || "Belum ada kontak"}
        actions={<LinkButton href={`/vendor/${id}/edit`} variant="secondary">Ubah</LinkButton>}
      />
      <StatGrid count={4}>
        <Stat label="Batch PO dikerjakan" value={vendor.campaigns.length} icon="tag" />
        <Stat label="Penilaian" value={stats.avgRating ? `${stats.avgRating.toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari 5` : "Belum ada"} icon="check" />
        <Stat label="Pernah telat" value={stats.jumlahTelat ? `${stats.jumlahTelat} kali` : "Tidak pernah"} note={stats.jumlahTelat ? `Total ${stats.totalHariTelat} hari` : undefined} icon="clock" />
        <Stat label="Sisa utang ke vendor" value={formatRupiah(outstanding.utang)} icon="wallet" />
      </StatGrid>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Pembayaran ke vendor" subtitle="Tagihan dihitung dari harga modal setiap unit yang sudah diproses." action={<LinkButton href={`/api/keuangan/vendor/${id}/rekap`} variant="secondary" target="_blank">Unduh rekap</LinkButton>} />
            <dl className="divide-y divide-sand-100 border-b border-sand-100 sm:grid sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="flex items-baseline justify-between gap-3 px-4 py-3 sm:block sm:px-5"><dt className="text-sm font-bold text-sand-500">Total tagihan</dt><dd className="text-base sm:mt-0.5 sm:text-lg font-extrabold text-sand-900">{formatRupiah(outstanding.tagihan)}</dd></div>
              <div className="flex items-baseline justify-between gap-3 px-4 py-3 sm:block sm:px-5"><dt className="text-sm font-bold text-sand-500">Sudah dibayar</dt><dd className="text-base sm:mt-0.5 sm:text-lg font-extrabold text-brand-700">{formatRupiah(outstanding.dibayar)}</dd></div>
            </dl>
            {payments.length > 0 && (
              <ul className="divide-y divide-sand-100 border-b border-sand-100">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                    <span className="min-w-0"><span className="block text-sand-700">{formatTanggal(payment.paidAt)}</span>{payment.notes && <span className="block text-xs text-sand-500">{payment.notes}</span>}</span>
                    <b className="shrink-0 text-sand-900">{formatRupiah(payment.amount)}</b>
                  </li>
                ))}
              </ul>
            )}
            <div className="px-4 py-4 sm:px-5">
              {vendor.campaigns.length === 0
                ? <p className="text-sm text-sand-500">Pembayaran bisa dicatat setelah vendor ini dipilih di sebuah Batch PO.</p>
                : <Collapsible title="Catat pembayaran" defaultOpen={outstanding.utang > 0 && payments.length === 0}><VendorPaymentForm vendorId={id} campaigns={vendor.campaigns.map((c) => ({ id: c.id, namaProduk: c.namaProduk }))} /></Collapsible>}
            </div>
          </Card>

          <Card>
            <CardHeader title="Batch PO dan penilaian" />
            {vendor.campaigns.length === 0 ? <EmptyState title="Belum mengerjakan Batch PO" description="Pilih vendor ini saat membuat atau mengubah Batch PO." /> : (
              <ul className="divide-y divide-sand-100">
                {vendor.campaigns.map((campaign) => {
                  const evaluation = vendor.evaluations.find((item) => item.campaign.id === campaign.id);
                  const items = vendor.variants.filter((variant) => variant.campaign.id === campaign.id);
                  return (
                    <li key={campaign.id} className="px-4 py-3 sm:px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link href={`/pre-orders/${campaign.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{campaign.namaProduk}</Link>
                          {items.length > 0 && <p className="text-xs text-sand-500">{items.map((item) => item.namaVarian).join(", ")}</p>}
                        </div>
                        <CampaignBadge status={campaign.status} />
                      </div>
                      {evaluation ? (
                        <div className="mt-1.5 text-sm text-sand-600">
                          <p><span className="text-accent-600">{ratingStars(evaluation.rating)}</span> {KETEPATAN_LABEL[evaluation.ketepatanWaktu]}{evaluation.ketepatanWaktu === "TELAT" && evaluation.jumlahHariTelat ? ` ${evaluation.jumlahHariTelat} hari` : ""}, {KUALITAS_LABEL[evaluation.kesesuaianKualitas].toLowerCase()}</p>
                          {evaluation.catatan && <p className="text-sand-500">{evaluation.catatan}</p>}
                        </div>
                      ) : <p className="mt-1.5 text-xs text-sand-500">Belum dinilai</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="space-y-4 p-4 sm:p-5">
            <div><h2 className="text-base font-extrabold text-sand-900">Daftar harga</h2><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-sand-700">{vendor.pricelist || "Belum diisi."}</p></div>
            <div><h2 className="text-base font-extrabold text-sand-900">Catatan</h2><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-sand-700">{vendor.catatanUmum || "Belum ada catatan."}</p></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
