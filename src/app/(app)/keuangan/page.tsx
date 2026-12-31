import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Card, CardHeader, EmptyState, LinkButton } from "@/components/ui";
import { FilterBar } from "@/components/FilterBar";
import { DataTable, PageHeader, Stat, StatGrid, Tabs, TaskList, type Task } from "@/components/page";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { Adjustments, type AdjustmentRow } from "./Adjustments";

export const dynamic = "force-dynamic";

type KeuanganSummary = {
  totalTransaksi: number;
  totalTerverifikasi: number;
  totalNilaiPesanan: number;
  totalHpp: number;
  labaSetelahHpp: number;
  hppBelumLengkap: number;
  ordersWithIncompleteHpp: { orderId: string; campaignId: string; kampanye: string; totalNilaiPesanan: number }[];
  perKampanye: { campaignId: string; kampanye: string; jumlahTransaksi: number; totalTerverifikasi: number; totalNilaiPesanan: number; totalHpp: number; labaSetelahHpp: number; danaPembatalanDitahan: number; biaya: number; pemasukanLain: number; labaBersih: number }[];
  danaPembatalanDitahan: number;
  totalRefund: number;
  refundBelumDicatat: { orderId: string; namaPembeli: string; kampanye: string; dibayar: number }[];
  totalBiaya: number;
  totalPemasukanLain: number;
  biayaPerKategori: { kategori: string; label: string; jumlah: number }[];
  labaBersih: number;
};

type PiutangRow = {
  orderId: string;
  kampanye: string;
  buyerNameSnapshot: string;
  totalPesanan: number;
  totalDibayar: number;
  sisaPiutang: number;
};

type Tab = "cashflow" | "ringkasan" | "biaya" | "piutang";
const TABS: [Tab, string][] = [
  ["cashflow", "Ringkasan"],
  ["ringkasan", "Per Batch PO"],
  ["biaya", "Biaya & pemasukan"],
  ["piutang", "Tagihan Buyer"],
];

export default async function KeuanganPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; campaign?: string; from?: string; to?: string }>;
}) {
  const sp = await searchParams;
  const query = { campaign: sp.campaign, from: sp.from, to: sp.to };
  const tab: Tab = TABS.some(([t]) => t === sp.tab) ? (sp.tab as Tab) : "cashflow";

  let summary: KeuanganSummary;
  let piutang: PiutangRow[];
  let adjustments: AdjustmentRow[];
  let campaignList: { id: string; namaProduk: string }[];
  try {
    [summary, piutang, adjustments, campaignList] = await Promise.all([
      api.get<KeuanganSummary>("/keuangan/laba-bersih", query),
      api.get<PiutangRow[]>("/keuangan/piutang", query),
      api.get<AdjustmentRow[]>("/keuangan/penyesuaian", query),
      api.listAll<{ id: string; namaProduk: string }>("/pre-orders", { sort: "namaProduk", order: "asc" }),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login?callbackUrl=%2Fkeuangan");
    }
    throw error;
  }

  const totalPiutang = piutang.reduce((sum, row) => sum + row.sisaPiutang, 0);
  const tagihan = [...piutang].sort((a, b) => b.sisaPiutang - a.sisaPiutang);
  const belumDihitung = new Map<string, number>();
  for (const order of summary.ordersWithIncompleteHpp) belumDihitung.set(order.campaignId, (belumDihitung.get(order.campaignId) ?? 0) + 1);
  const tabHref = (t: Tab) => {
    const p = new URLSearchParams();
    if (t !== "cashflow") p.set("tab", t);
    if (sp.campaign) p.set("campaign", sp.campaign);
    if (sp.from) p.set("from", sp.from);
    if (sp.to) p.set("to", sp.to);
    const qs = p.toString();
    return qs ? `/keuangan?${qs}` : "/keuangan";
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Keuangan"
        description="Lihat penjualan, laba, dan hal yang masih perlu Anda bereskan."
        actions={<LinkButton href="/export?jenis=keuangan" variant="secondary">Unduh laporan</LinkButton>}
      />
      <Tabs label="Bagian keuangan" items={TABS.map(([t, label]) => ({ href: tabHref(t), label, active: tab === t, count: t === "piutang" ? piutang.length : undefined }))} />
      <FilterBar fields={[
        { type: "select", name: "campaign", label: "Batch PO", all: "Semua Batch PO", options: campaignList.map((c) => ({ value: c.id, label: c.namaProduk })) },
        { type: "period", from: "from", to: "to" },
      ]} />

      {tab === "cashflow" && <Ringkasan summary={summary} totalPiutang={totalPiutang} jumlahPiutang={piutang.length} tabHref={tabHref} />}

      {tab === "ringkasan" && (
        <Card>
          <CardHeader title="Laba per Batch PO" subtitle="Penjualan dikurangi harga modal dan biaya. Pesanan tanpa harga modal belum ikut dihitung." />
          {summary.perKampanye.length === 0 ? (
            <EmptyState title="Belum ada data pada periode ini" description="Coba pilih periode lain atau semua Batch PO." />
          ) : (
            <DataTable
              rows={summary.perKampanye}
              rowKey={(row) => row.campaignId}
              columns={[
                { key: "po", header: "Batch PO", mobile: "title", className: "min-w-48", cell: (row) => <><Link href={`/pre-orders/${row.campaignId}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{row.kampanye}</Link>{belumDihitung.has(row.campaignId)
                  ? <Link href={`/pre-orders/${row.campaignId}?tab=produk`} className="block text-xs font-bold text-accent-700 hover:underline">{belumDihitung.get(row.campaignId)} pesanan belum dihitung, isi harga modal</Link>
                  : <p className="text-xs text-sand-500">{row.jumlahTransaksi} pembayaran</p>}</> },
                { key: "nilai", header: "Penjualan", align: "right", cell: (row) => formatRupiah(row.totalNilaiPesanan) },
                { key: "hpp", header: "Modal barang", align: "right", cell: (row) => formatRupiah(row.totalHpp) },
                { key: "biaya", header: "Biaya", align: "right", cell: (row) => formatRupiah(row.biaya) },
                { key: "lain", header: "Pemasukan lain", align: "right", cell: (row) => formatRupiah(row.pemasukanLain + row.danaPembatalanDitahan) },
                { key: "laba", header: "Laba bersih", align: "right", mobile: "aside", mobileCell: (row) => <><p className="text-xs text-sand-500">Laba bersih</p><p className={`font-extrabold tabular-nums ${row.labaBersih < 0 ? "text-rose-700" : "text-brand-700"}`}>{formatRupiah(row.labaBersih)}</p></>, cell: (row) => <strong className={row.labaBersih < 0 ? "text-rose-700" : "text-brand-700"}>{formatRupiah(row.labaBersih)}</strong> },
              ]}
            />
          )}
        </Card>
      )}

      {tab === "biaya" && <Adjustments rows={adjustments} campaigns={campaignList} today={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())} selected={sp.campaign} />}

      {tab === "piutang" && (
        // Piutang Buyer (PRD v2.3.8 §5.5) — terpisah, bukan pengurang laba
        <Card>
          <CardHeader title={`Belum dibayar ${formatRupiah(totalPiutang)}`} subtitle={`${piutang.length} pesanan aktif yang belum lunas, dari sisa terbesar. Angka ini tidak mengurangi laba.`} />
          {tagihan.length === 0 ? (
            <EmptyState title="Semua pesanan sudah lunas" description="Tidak ada tagihan Buyer pada filter ini." />
          ) : (
            <DataTable
              rows={tagihan}
              rowKey={(row) => row.orderId}
              columns={[
                { key: "buyer", header: "Pembeli", mobile: "title", cell: (row) => <><Link href={`/pesanan/${row.orderId}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{row.buyerNameSnapshot}</Link><p className="text-xs text-sand-500">{row.kampanye}</p></> },
                { key: "bayar", header: "Sudah dibayar", className: "min-w-52", cell: (row) => <PaidBar paid={row.totalDibayar} total={row.totalPesanan} />, },
                { key: "sisa", header: "Sisa tagihan", align: "right", mobile: "aside", mobileCell: (row) => <><p className="text-xs text-sand-500">Sisa</p><p className="font-extrabold tabular-nums text-rose-700">{formatRupiah(row.sisaPiutang)}</p></>, cell: (row) => <strong className="text-rose-700">{formatRupiah(row.sisaPiutang)}</strong> },
                { key: "aksi", header: "Aksi", align: "right", mobile: "none", cell: (row) => <Link href={`/pesanan/${row.orderId}`} className="font-bold text-brand-700 hover:underline">Buka pesanan</Link> },
              ]}
            />
          )}
        </Card>
      )}
    </div>
  );
}

function PaidBar({ paid, total }: { paid: number; total: number }) {
  const percent = total > 0 ? Math.min(100, Math.max(0, (paid / total) * 100)) : 0;
  return (
    <div className="max-md:col-span-2">
      <p className="text-sm tabular-nums text-sand-700">{formatRupiah(paid)} <span className="text-sand-500">dari {formatRupiah(total)}</span></p>
      <div className="mt-1.5 h-1.5 max-w-60 overflow-hidden rounded-full bg-sand-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} /></div>
    </div>
  );
}

function Ringkasan({ summary, totalPiutang, jumlahPiutang, tabHref }: { summary: KeuanganSummary; totalPiutang: number; jumlahPiutang: number; tabHref: (tab: Tab) => string }) {
  // HPP diisi di Produk dalam Batch PO, jadi tugasnya dikelompokkan per Batch PO.
  const hpp = new Map<string, { kampanye: string; jumlah: number; nilai: number }>();
  for (const order of summary.ordersWithIncompleteHpp) {
    const row = hpp.get(order.campaignId) ?? { kampanye: order.kampanye, jumlah: 0, nilai: 0 };
    row.jumlah += 1;
    row.nilai += order.totalNilaiPesanan;
    hpp.set(order.campaignId, row);
  }
  const belumDihitung = [...hpp.values()].reduce((sum, row) => sum + row.nilai, 0);
  const penjualan = summary.totalNilaiPesanan + belumDihitung;

  const tasks: Task[] = [
    ...[...hpp.entries()].map(([id, row]): Task => ({
      key: `hpp-${id}`, icon: "tag", title: `Isi harga modal di ${row.kampanye}`,
      description: `${row.jumlah} pesanan belum dihitung labanya karena harga modal produknya kosong.`,
      value: formatRupiah(row.nilai), href: `/pre-orders/${id}?tab=produk`, cta: "Isi harga modal",
    })),
    ...summary.refundBelumDicatat.map((order): Task => ({
      key: `refund-${order.orderId}`, icon: "refund", title: `Catat refund ${order.namaPembeli}`,
      description: `Pesanan di ${order.kampanye} batal setelah Buyer membayar.`,
      value: formatRupiah(order.dibayar), href: `/pesanan/${order.orderId}#refund`, cta: "Catat refund",
    })),
    ...(summary.totalNilaiPesanan > 0 && summary.totalBiaya === 0 ? [{
      key: "biaya", icon: "coins", tone: "default", title: "Belum ada biaya yang dicatat",
      description: "Biaya payment gateway, subsidi ongkir, dan kompensasi tidak terbaca otomatis.",
      href: tabHref("biaya"), cta: "Catat biaya",
    } satisfies Task] : []),
    ...(jumlahPiutang > 0 ? [{
      key: "tagihan", icon: "wallet", tone: "default", title: `${jumlahPiutang} pesanan belum lunas`,
      description: "Ingatkan Buyer sebelum deadline pelunasan.",
      value: formatRupiah(totalPiutang), href: tabHref("piutang"), cta: "Lihat tagihan",
    } satisfies Task] : []),
  ];

  const margin = summary.totalNilaiPesanan > 0 ? Math.round((summary.labaBersih / summary.totalNilaiPesanan) * 100) : null;
  return (
    <>
      <StatGrid count={3}>
        <Stat label="Penjualan" icon="bag" value={formatRupiah(penjualan)} note="Nilai pesanan yang pembayarannya sudah masuk" />
        <Stat label="Laba bersih" icon="trend" tone="good" value={formatRupiah(summary.labaBersih)} note={margin === null ? "Belum ada pesanan yang bisa dihitung" : `${margin}% dari penjualan, sudah dikurangi modal dan biaya`} />
        <Stat label="Belum dibayar Buyer" icon="wallet" tone={jumlahPiutang > 0 ? "warn" : "default"} value={formatRupiah(totalPiutang)} note={jumlahPiutang > 0 ? `Sisa tagihan dari ${jumlahPiutang} pesanan` : "Semua pesanan sudah lunas"} href={jumlahPiutang > 0 ? tabHref("piutang") : undefined} className="col-span-2 sm:col-span-1" />
      </StatGrid>

      <TaskList
        title="Yang perlu dicek"
        description="Selesaikan dari atas supaya angka laba lengkap dan benar."
        tasks={tasks}
        doneTitle="Semua sudah lengkap"
        doneDescription="Tidak ada data keuangan yang perlu dilengkapi pada filter ini."
      />

      <Card>
        <CardHeader title="Dari penjualan sampai laba bersih" subtitle="Setiap baris menambah atau mengurangi baris di atasnya" />
        <dl className="divide-y divide-sand-100 text-sm">
          <Line label="Penjualan" note="Harga yang dibayar Buyer, sudah termasuk potongan promo" value={penjualan} />
          {belumDihitung > 0 && <Line label="Belum dihitung" note="Pesanan yang harga modalnya masih kosong" value={-belumDihitung} />}
          <Line label="Modal barang (HPP)" note="Harga beli produk dari vendor" value={-summary.totalHpp} />
          <Line label="Untung sebelum biaya" value={summary.labaSetelahHpp} strong />
          {summary.danaPembatalanDitahan !== 0 && <Line label="Sisa dana pesanan batal" note={`Yang tidak dikembalikan, setelah refund ${formatRupiah(summary.totalRefund)}`} value={summary.danaPembatalanDitahan} plus />}
          {summary.biayaPerKategori.map((row) => <Line key={row.kategori} label={row.label} value={row.kategori === "OTHER_INCOME" ? row.jumlah : -row.jumlah} plus={row.kategori === "OTHER_INCOME"} />)}
          <Line label="Laba bersih" value={summary.labaBersih} strong total />
        </dl>
        <p className="border-t border-sand-100 px-5 py-4 text-sm leading-6 text-sand-500">Biaya lain hanya terhitung bila Anda <Link href={tabHref("biaya")} className="font-bold text-brand-700 underline underline-offset-2">mencatatnya</Link>. Pesanan batal tidak masuk penjualan maupun modal.</p>
      </Card>
    </>
  );
}

function Line({ label, note, value, strong, total, plus }: { label: string; note?: string; value: number; strong?: boolean; total?: boolean; plus?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 px-5 py-3.5 ${total ? "bg-brand-50" : strong ? "bg-sand-50" : ""}`}>
      <dt className={strong ? "font-extrabold text-sand-900" : "text-sand-800"}>{label}{note && <span className="mt-0.5 block text-xs leading-4 text-sand-500">{note}</span>}</dt>
      <dd className={`shrink-0 tabular-nums ${total ? "text-lg font-extrabold" : "font-bold"} ${value < 0 ? "text-rose-700" : total ? "text-brand-700" : "text-sand-900"}`}>{value < 0 ? "− " : plus ? "+ " : ""}{formatRupiah(Math.abs(value))}</dd>
    </div>
  );
}
