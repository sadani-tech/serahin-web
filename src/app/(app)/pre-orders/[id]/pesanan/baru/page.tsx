import { PageHeader } from "@/components/page";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { OrderForm } from "@/app/(app)/pesanan/OrderForm";
import { createOrder } from "@/app/(app)/pesanan/actions";
import { campaignMenerimaPesanan } from "@/lib/domain";
import { formatWaktu, toNumber } from "@/lib/format";
import { richTextToPlain } from "@/lib/sanitize";
import type { CampaignStatus } from "@/lib/types";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { CopyButton } from "@/components/CopyButton";
import type { PromoRule } from "@/lib/quantity-promo";

export const dynamic = "force-dynamic";

type CampaignDetail = {
  namaProduk: string;
  promotion: { name: string; promoMinQuantity: number | null; promoRules?: PromoRule[]; promoDiscountPerUnit: string; isActive: boolean } | null;
  deskripsi: string | null;
  status: CampaignStatus;
  tanggalTutup: string;
  variants: {
    id: string;
    namaVarian: string;
    sisa: number;
    harga: string;
    warna: string[];
    ukuranPilihan: string[];
  }[];
};

export default async function TambahPesananPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let campaign: CampaignDetail;
  try {
    campaign = await api.get<CampaignDetail>(`/pre-orders/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const bisaPesan = campaignMenerimaPesanan(campaign.status);

  const variantOptions = campaign.variants.map((v) => ({
    id: v.id,
    namaVarian: v.namaVarian,
    sisa: v.sisa,
    harga: toNumber(v.harga),
    warna: v.warna ?? [],
    ukuranPilihan: v.ukuranPilihan ?? [],
  }));

  const action = createOrder.bind(null, id);
  const deskripsiPlain = campaign.deskripsi
    ? richTextToPlain(campaign.deskripsi)
    : "";

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader
        back={{ href: `/pre-orders/${id}?tab=pesanan`, label: campaign.namaProduk }}
        title="Tambah pesanan"
        description={`PO ditutup ${formatWaktu(campaign.tanggalTutup)}.`}
        actions={deskripsiPlain && <CopyButton text={deskripsiPlain} label="Salin deskripsi" />}
      />

      {!bisaPesan ? (
        <Card><EmptyState title="Batch PO ini belum menerima pesanan" description="Ubah tahapnya menjadi Dibuka dulu dari halaman Batch PO." action={<LinkButton href={`/pre-orders/${id}`}>Buka Batch PO</LinkButton>} /></Card>
      ) : (
        <OrderForm
          action={action}
          variants={variantOptions}
          promotion={campaign.promotion && { ...campaign.promotion, promoDiscountPerUnit: toNumber(campaign.promotion.promoDiscountPerUnit) }}
          submitLabel="Simpan pesanan"
          withBuktiPembayaran
        />
      )}
    </div>
  );
}
