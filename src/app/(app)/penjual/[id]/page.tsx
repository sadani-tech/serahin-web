import { ActionForm } from "@/components/ActionForm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { SALES_EVENT_STATUS, SELLER_STATUS } from "@/lib/domain";
import { DestructiveActionForm } from "@/components/DestructiveActionForm";
import { Notice, PageHeader, Pill, Stat, StatGrid } from "@/components/page";
import { Card, CardHeader, EmptyState, Input, ScrollList } from "@/components/ui";
import { Collapsible } from "@/components/Collapsible";
import { archiveSeller, reactivateSeller, rejectSeller, resendSellerActivation, suspendSeller } from "../../management-actions";
import { IdentityButton, SellerApprovalForm } from "./SellerVerification";
import { PaymentGatewayToggle } from "./PaymentGatewayToggle";

type Detail = {
  id: string; slug: string; businessName: string; description: string | null; contactEmail: string | null; contactPhone: string | null;
  status: "PENDING_APPROVAL" | "ACTIVE" | "REJECTED" | "SUSPENDED"; statusReason: string | null; paymentGatewayEnabled: boolean; registeredAt: string;
  identityDocument: { uploadedAt: string } | null;
  account: { name: string; email: string; isActive: boolean; emailVerifiedAt: string | null; lastLoginAt: string | null } | null;
  summary: { eventCount: number; orderCount: number; transactionValue: number; resellerCount: number };
  salesEvents: { id: string; title: string; status: string; createdAt: string; _count: { orders: number; items: number } }[];
  auditEvents: { id: string; action: string; actorType: string; createdAt: string; metadata: unknown }[];
};

const actorLabel: Record<string, string> = { ADMIN: "Admin", SELLER: "Seller", BUYER: "Buyer", SYSTEM: "Sistem" };
const auditLabel:Record<string,string>={
  SELLER_APPLICATION_CREATED:"Pengajuan Seller masuk",SELLER_APPROVED:"Pengajuan disetujui",SELLER_REJECTED:"Pengajuan ditolak",
  SELLER_IDENTITY_VIEWED:"KTP dibuka",SELLER_SUSPENDED:"Seller ditangguhkan",SELLER_REACTIVATED:"Seller diaktifkan kembali",
  SELLER_ACTIVATION_REISSUED:"Email aktivasi dikirim ulang",SELLER_PROFILE_UPDATED:"Profil toko diubah",SELLER_PHONE_CHANGE_REQUESTED:"Pergantian nomor diajukan",
  SELLER_PAYMENT_GATEWAY_TOGGLED:"Pembayaran otomatis diubah",SELLER_BANK_ACCOUNT_CREATED:"Rekening ditambahkan",SELLER_BANK_ACCOUNT_UPDATED:"Rekening diubah",SELLER_BANK_ACCOUNT_DELETED:"Rekening dihapus",
  SELLER_PROMOTION_CREATED:"Promo dibuat",SELLER_PROMOTION_UPDATED:"Promo diubah",SELLER_PROMOTION_DELETED:"Promo dihapus",SELLER_DATA_REMOVED:"Data Seller dihapus",
  FINANCE_ADJUSTMENT_RECORDED:"Biaya atau pemasukan dicatat",FINANCE_ADJUSTMENT_DELETED:"Catatan biaya atau pemasukan dihapus",VENDOR_PAYMENT_RECORDED:"Pembayaran vendor dicatat",
  PO_PROMO_CORRECTED:"Harga pesanan disesuaikan dengan promo",DP_SHORTFALL_CORRECTED:"Kekurangan DP dirapikan",KEUANGAN_EXPORTED:"Laporan keuangan diunduh",
  BROADCAST_CREATED:"Broadcast dibuat",BROADCAST_CANCELLED:"Broadcast dibatalkan",BROADCAST_RETRY_FAILED:"Broadcast yang gagal dikirim ulang",
};
/** Catatan verifikasi atau alasan keputusan; metadata lain tidak ditampilkan. */
function auditDetail(metadata:unknown):string|null{
  if(!metadata||typeof metadata!=="object")return null;
  const{checks,note,reason,identityDocument}=metadata as{checks?:unknown;note?:unknown;reason?:unknown;identityDocument?:unknown};
  const lines:string[]=[];
  if(checks)lines.push(`${identityDocument?"KTP":"Identitas"}, deskripsi bisnis, dan nomor WhatsApp sudah diperiksa.`);
  if(typeof note==="string"&&note)lines.push(`Catatan: ${note}`);
  if(typeof reason==="string"&&reason)lines.push(`Alasan: ${reason}`);
  return lines.join("\n")||null;
}

const primary = "min-h-10 rounded-full bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700";
const danger = "min-h-10 rounded-full border border-rose-300 px-5 text-sm font-bold text-rose-700 hover:bg-rose-50";

export default async function SellerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let seller: Detail;
  try {
    seller = await api.get<Detail>(`/admin/sellers/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const pending = seller.status === "PENDING_APPROVAL";
  const needsActivation = seller.status === "ACTIVE" && !seller.account?.emailVerifiedAt;
  const identity = seller.identityDocument && (
    <div className="flex flex-wrap items-center gap-3">
      <IdentityButton sellerId={seller.id} />
      <p className="text-xs text-sand-500">Diunggah {formatTanggal(seller.identityDocument.uploadedAt)}. Setiap pembukaan tercatat.</p>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: "/penjual", label: "Penjual" }}
        title={seller.businessName}
        badge={<Pill tone={SELLER_STATUS[seller.status].tone}>{SELLER_STATUS[seller.status].label}</Pill>}
        description={[seller.contactEmail, seller.contactPhone, `bergabung ${formatTanggal(seller.registeredAt)}`].filter(Boolean).join(" · ")}
        actions={<Link href={`/store/${seller.slug}`} className="inline-flex min-h-10 items-center rounded-full border border-sand-300 bg-white px-4 text-sm font-bold text-sand-800 hover:bg-sand-50">Lihat toko</Link>}
      />
      {seller.statusReason && seller.status !== "ACTIVE" && <Notice tone="danger"><b>Alasan:</b> {seller.statusReason}</Notice>}

      {pending && (
        <Card>
          <CardHeader title="Periksa pengajuan toko" subtitle="Setelah disetujui, Seller menerima email untuk mengaktifkan akunnya." />
          <div className="space-y-4 p-4 sm:p-5">
            {identity}
            <SellerApprovalForm sellerId={seller.id} hasIdentity={!!seller.identityDocument} />
            <div className="border-t border-sand-100 pt-4">
              <Collapsible title="Tolak pengajuan ini">
                <ActionForm success="Pengajuan ditolak." action={rejectSeller.bind(null, seller.id)} className="flex flex-wrap gap-2">
                  <Input name="reason" required aria-label="Alasan penolakan" placeholder="Alasan penolakan, dikirim ke Seller" className="min-w-52 flex-1" />
                  <button type="submit" className={danger}>Tolak pengajuan</button>
                </ActionForm>
              </Collapsible>
            </div>
          </div>
        </Card>
      )}
      {needsActivation && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div><h2 className="text-base font-extrabold text-sand-900">Akun belum diaktifkan</h2><p className="mt-0.5 text-sm text-sand-500">Seller belum membuka email aktivasi.</p></div>
          <ActionForm success="Email aktivasi dikirim ulang." action={resendSellerActivation.bind(null, seller.id)}><button type="submit" className={primary}>Kirim ulang aktivasi</button></ActionForm>
        </Card>
      )}

      <StatGrid count={4}>
        <Stat label="Batch PO" value={seller.summary.eventCount} icon="tag" />
        <Stat label="Pesanan" value={seller.summary.orderCount} icon="bag" />
        <Stat label="Nilai transaksi" value={formatRupiah(seller.summary.transactionValue)} icon="wallet" />
        <Stat label="Reseller aktif" value={seller.summary.resellerCount} icon="users" />
      </StatGrid>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Batch PO" />
            {seller.salesEvents.length === 0 ? <EmptyState title="Belum ada Batch PO" /> : (
              <ScrollList maxRows={8} rowHeight={4}><ul className="divide-y divide-sand-100">
                {seller.salesEvents.map((event) => (
                  <li key={event.id}>
                    <Link href={`/pre-orders/${event.id}`} className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sand-50 sm:px-5">
                      <span className="min-w-0"><span className="block text-sm font-bold text-sand-900">{event.title}</span><span className="block text-xs text-sand-500">{event._count.orders} pesanan · {event._count.items} produk · dibuat {formatTanggal(event.createdAt)}</span></span>
                      <Pill tone={event.status === "OPEN" ? "good" : "default"}>{SALES_EVENT_STATUS[event.status] ?? event.status}</Pill>
                    </Link>
                  </li>
                ))}
              </ul></ScrollList>
            )}
          </Card>
          <Card>
            <CardHeader title="Riwayat aktivitas" />
            {seller.auditEvents.length === 0 ? <EmptyState title="Belum ada aktivitas" /> : (
              <ScrollList className="divide-y divide-sand-100" maxRows={8} rowHeight={4.5}>
                {seller.auditEvents.map((event) => {
                  const detail = auditDetail(event.metadata);
                  return (
                    <div key={event.id} className="px-4 py-3 sm:px-5">
                      <p className="text-sm font-bold text-sand-800">{auditLabel[event.action] ?? sentence(event.action)}</p>
                      {detail && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-sand-700">{detail}</p>}
                      <p className="mt-0.5 text-xs text-sand-500">{actorLabel[event.actorType] ?? event.actorType} · {formatTanggal(event.createdAt)}</p>
                    </div>
                  );
                })}
              </ScrollList>
            )}
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="space-y-3 p-4 sm:p-5">
            <h2 className="text-base font-extrabold text-sand-900">Profil toko</h2>
            <p className="whitespace-pre-wrap text-sm leading-6 text-sand-700">{seller.description || "Belum ada deskripsi."}</p>
            {seller.account && <p className="text-sm text-sand-500">Login terakhir {seller.account.lastLoginAt ? formatTanggal(seller.account.lastLoginAt) : "belum pernah"}</p>}
            {!pending && identity}
          </Card>
          <PaymentGatewayToggle sellerId={seller.id} initialEnabled={seller.paymentGatewayEnabled} />
          <Card className="space-y-4 p-4 sm:p-5">
            <h2 className="text-base font-extrabold text-sand-900">Akses toko</h2>
            {seller.status === "SUSPENDED" && <ActionForm success="Toko aktif kembali." action={reactivateSeller.bind(null, seller.id)}><button type="submit" className={`${primary} w-full`}>Aktifkan kembali</button></ActionForm>}
            {seller.status === "ACTIVE" && (
              <Collapsible title="Tangguhkan toko">
                <ActionForm success="Toko ditangguhkan." action={suspendSeller.bind(null, seller.id)} className="space-y-2">
                  <p className="text-sm text-sand-500">Seller tidak bisa login dan tokonya tidak tampil sampai diaktifkan kembali.</p>
                  <Input name="reason" required aria-label="Alasan penangguhan" placeholder="Alasan penangguhan" />
                  <button type="submit" className={`${danger} w-full`}>Tangguhkan toko</button>
                </ActionForm>
              </Collapsible>
            )}
            <Collapsible title="Hapus data toko">
              <p className="mb-3 text-sm text-sand-500">Toko yang pernah punya pesanan hanya dinonaktifkan. Riwayat transaksinya tetap ada.</p>
              <DestructiveActionForm compact action={archiveSeller.bind(null, id)} target={seller.slug} label="Hapus data toko" list="/penjual" />
            </Collapsible>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** Kode aktivitas baru yang belum punya label: "ABC_DEF" menjadi "Abc def". */
function sentence(code: string) {
  const text = code.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
