import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import type { ResellerPriceEvent, ResellerPriceList, SellerResellerPage } from "@/lib/reseller";
import { FilterBar } from "@/components/FilterBar";
import { Notice, PageHeader, Tabs } from "@/components/page";
import { Pagination } from "@/components/Pagination";
import { Card, EmptyState, LinkButton } from "@/components/ui";
import { AcceptResellersToggle } from "./AcceptResellersToggle";
import { AddResellerButton } from "./AddResellerButton";
import { BatchPicker } from "./BatchPicker";
import { ResellerPriceEditor } from "./ResellerPriceEditor";
import { ResellerTable } from "./ResellerTable";

export const dynamic = "force-dynamic";

type Params = { tab?: string; search?: string; status?: string; page?: string; limit?: string; po?: string };

/** Harga bisa belum ada bila Batch PO-nya baru saja dihapus. */
async function loadPrices(id: string) {
  try {
    return await api.get<ResellerPriceList>(`/seller/resellers/prices/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export default async function ResellerPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const tab = sp.tab === "pengajuan" || sp.tab === "harga" ? sp.tab : "daftar";
  const status = tab === "pengajuan" ? "PENDING" : sp.status === "ENDED" || sp.status === "REJECTED" ? sp.status : "ACTIVE";
  const [resellers, events] = await Promise.all([
    api.get<SellerResellerPage>("/seller/resellers", tab === "harga" ? { limit: 1 } : { status, search: sp.search, page: sp.page, limit: sp.limit }),
    api.get<ResellerPriceEvent[]>("/seller/resellers/prices"),
  ]);
  const { meta } = resellers;
  const event = events.find((item) => item.id === sp.po) ?? events[0];
  const prices = tab === "harga" && event ? await loadPrices(event.id) : null;
  const noPrices = events.length > 0 && events.every((item) => item.pricedCount === 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reseller"
        description="Pembeli yang mendapat harga khusus di toko Anda. Harganya sama untuk semua reseller dan hanya terlihat oleh mereka."
        actions={<AddResellerButton />}
      />
      <Tabs label="Bagian Reseller" items={[
        { href: "/reseller", label: "Daftar reseller", active: tab === "daftar", count: meta.activeCount, quiet: true },
        { href: "/reseller?tab=pengajuan", label: "Pengajuan", active: tab === "pengajuan", count: meta.pendingCount },
        { href: "/reseller?tab=harga", label: "Harga reseller", active: tab === "harga" },
      ]} />

      {tab !== "harga" && meta.activeCount > 0 && noPrices && (
        <Notice tone="warn">Belum ada harga reseller, jadi reseller Anda masih melihat harga normal. <Link href="/reseller?tab=harga" className="font-bold text-brand-700 underline underline-offset-2">Isi harga reseller</Link></Notice>
      )}

      {tab === "daftar" && (
        <>
          <FilterBar fields={[
            { type: "search", name: "search", placeholder: "Nama, email, atau WhatsApp" },
            { type: "select", name: "status", label: "Status", all: "Reseller aktif", options: [{ value: "ENDED", label: "Sudah berakhir" }, { value: "REJECTED", label: "Pengajuan ditolak" }] },
          ]} />
          <Card>
            {resellers.data.length
              ? <ResellerTable rows={resellers.data} />
              : sp.search || status !== "ACTIVE"
                ? <EmptyState title="Tidak ada data yang cocok" description="Ubah kata kunci atau hapus filter." />
                : <EmptyState title="Belum ada reseller" description="Tambahkan pembeli lewat email akunnya, atau tunggu pengajuan dari halaman toko Anda." />}
          </Card>
          <Pagination meta={meta} unit="reseller" />
        </>
      )}

      {tab === "pengajuan" && (
        <>
          <AcceptResellersToggle accepts={meta.acceptsResellers} />
          <Card>
            {resellers.data.length
              ? <ResellerTable rows={resellers.data} />
              : <EmptyState title="Tidak ada pengajuan yang menunggu" description={meta.acceptsResellers ? "Pembeli bisa mengajukan lewat tombol Ajukan jadi reseller di halaman toko Anda." : "Anda sedang tidak menerima pengajuan. Anda tetap bisa menambahkan reseller sendiri."} />}
          </Card>
          <Pagination meta={meta} unit="pengajuan" />
        </>
      )}

      {tab === "harga" && (
        event && prices ? (
          <>
            <BatchPicker events={events} selectedId={event.id} />
            {prices.items.length
              ? <ResellerPriceEditor key={`${prices.id}:${prices.items.map((item) => item.resellerPrice ?? "").join()}`} list={prices} />
              : <Card><EmptyState title="Batch PO ini belum punya produk" action={<LinkButton href={`/pre-orders/${event.id}?tab=produk`}>Tambah produk</LinkButton>} /></Card>}
          </>
        ) : (
          <Card><EmptyState title="Belum ada Batch PO yang berjalan" description="Harga reseller diisi per Batch PO. Buat Batch PO dulu, lalu isi harganya di sini." action={<LinkButton href="/pre-orders">Buka Pre-Order</LinkButton>} /></Card>
        )
      )}
    </div>
  );
}
