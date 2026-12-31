import Link from "next/link";
import { CampaignBadge } from "@/components/badges";
import { FilterBar } from "@/components/FilterBar";
import { DataTable, SectionTitle, Stat, StatGrid, TaskList, type Task } from "@/components/page";
import { QuotaBar } from "@/components/QuotaBar";
import { Card, CardHeader, EmptyState, LinkButton, ScrollList } from "@/components/ui";
import { api } from "@/lib/api";
import { getDashboardData, NEAR_DEADLINE_DAYS, STALE_TIMELINE_DAYS, type DashboardData } from "@/lib/dashboard";
import { CAMPAIGN_STATUS_LABEL } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import type { CampaignStatus } from "@/lib/types";

export type DashboardParams = { status?: string; dateFrom?: string; dateTo?: string; campaignId?: string };

const SHOWN_CAMPAIGNS = 8;

export async function loadDashboard(sp: DashboardParams) {
  const status = sp.status && sp.status in CAMPAIGN_STATUS_LABEL ? (sp.status as CampaignStatus) : undefined;
  const filters = { status, dateFrom: sp.dateFrom, dateTo: sp.dateTo, campaignId: sp.campaignId };
  const filtered = Object.values(filters).some(Boolean);
  // Daftar tugas selalu lengkap; filter hanya mengubah angka ringkasannya.
  const [all, summary, campaigns] = await Promise.all([
    getDashboardData({}),
    filtered ? getDashboardData(filters) : null,
    // FR-37.26: pilihan filter memuat seluruh Batch PO, bukan halaman pertama.
    api.listAll<{ id: string; namaProduk: string }>("/pre-orders", { sort: "namaProduk", order: "asc" }),
  ]);
  return { all, summary: summary ?? all, campaigns };
}

function tasksOf(data: DashboardData, admin: boolean): Task[] {
  const orders = admin ? data.menungguVerifikasi : data.pesananBaru;
  const tasks: (Task | false)[] = [
    data.pembayaranMenunggu > 0 && { key: "pay", icon: "card", title: `${data.pembayaranMenunggu} pembayaran menunggu verifikasi`, description: "Cocokkan bukti transfer dengan mutasi rekening.", href: "/verifikasi?tab=payments", cta: "Verifikasi" },
    orders > 0 && { key: "orders", icon: "bag", title: `${orders} pesanan baru menunggu persetujuan`, description: "Buyer baru bisa membayar setelah pesanan disetujui.", href: "/verifikasi?tab=orders", cta: "Tinjau" },
    data.perluPerhatian.length > 0 && { key: "due", icon: "clock", tone: "danger", title: `${data.perluPerhatian.length} pesanan mendekati atau melewati batas pelunasan`, description: "Hubungi Buyer supaya pesanan tidak tertunda.", href: "#pelunasan", cta: "Lihat daftar" },
    data.staleCampaigns.length > 0 && { key: "stale", icon: "calendar", title: `${data.staleCampaigns.length} Batch PO belum diberi kabar terbaru`, description: `Buyer belum mendapat kabar produksi selama ${STALE_TIMELINE_DAYS} hari atau lebih.`, href: "#kabar", cta: "Lihat daftar" },
    !admin && data.pengajuanReseller > 0 && { key: "reseller", icon: "users", title: `${data.pengajuanReseller} pembeli mengajukan jadi reseller`, description: "Setujui atau tolak supaya mereka tidak menunggu.", href: "/reseller?tab=pengajuan", cta: "Tinjau" },
    data.hppBelumLengkap > 0 && { key: "hpp", icon: "tag", title: `${data.hppBelumLengkap} pesanan belum punya harga modal`, description: "Laba belum bisa dihitung penuh sampai harga modalnya diisi.", href: "/keuangan", cta: "Lengkapi" },
    admin && data.operationalFailures.broadcast > 0 && { key: "broadcast", icon: "mail", tone: "danger", title: `${data.operationalFailures.broadcast} broadcast gagal terkirim`, description: "Buka broadcast untuk mengirim ulang.", href: "/broadcast", cta: "Periksa" },
    admin && data.operationalFailures.email > 0 && { key: "email", icon: "mail", tone: "danger", title: `${data.operationalFailures.email} email otomatis gagal terkirim`, description: "Sudah dicoba berulang kali. Periksa pengaturan email atau alamat tujuannya." },
  ];
  return tasks.filter((task): task is Task => !!task);
}

export function DashboardOverview({ all, summary, campaigns, admin = false }: Awaited<ReturnType<typeof loadDashboard>> & { admin?: boolean }) {
  const lists = [all.perluPerhatian.length > 0, all.staleCampaigns.length > 0].filter(Boolean).length;
  return (
    <>
      <TaskList title="Yang perlu dikerjakan" tasks={tasksOf(all, admin)} doneTitle="Tidak ada yang tertunda" doneDescription="Pesanan, pembayaran, dan kabar produksi sudah beres." />

      {lists > 0 && (
        <div className={`grid items-start gap-5 ${lists > 1 ? "lg:grid-cols-2" : ""}`}>
          {all.perluPerhatian.length > 0 && (
            <Card className="scroll-mt-24" id="pelunasan">
              <CardHeader title="Batas pelunasan" subtitle={`Belum lunas dan jatuh tempo dalam ${NEAR_DEADLINE_DAYS} hari`} />
              <ScrollList><ul className="divide-y divide-sand-100">
                {all.perluPerhatian.map((item) => (
                  <li key={item.orderId}>
                    <Link href={`/pesanan/${item.orderId}`} className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sand-50 sm:px-5">
                      <span className="min-w-0"><span className="block truncate text-sm font-bold text-sand-900">{item.namaPembeli}</span><span className="block truncate text-xs text-sand-500">{item.namaProduk} · {item.varian}</span></span>
                      <span className="shrink-0 text-right"><span className="block text-sm font-extrabold tabular-nums text-sand-900">{formatRupiah(item.sisa)}</span><span className={`block text-xs font-bold ${item.lewat ? "text-rose-700" : "text-sand-600"}`}>{item.lewat ? `Lewat ${Math.abs(item.hariTersisa ?? 0)} hari` : item.hariTersisa === 0 ? "Hari ini" : `${item.hariTersisa} hari lagi`}</span></span>
                    </Link>
                  </li>
                ))}
              </ul></ScrollList>
            </Card>
          )}
          {all.staleCampaigns.length > 0 && (
            <Card className="scroll-mt-24" id="kabar">
              <CardHeader title="Belum diberi kabar" subtitle="Tambahkan update timeline supaya Buyer tahu perkembangannya" />
              <ScrollList><ul className="divide-y divide-sand-100">
                {all.staleCampaigns.map((item) => (
                  <li key={item.id}>
                    <Link href={`/pre-orders/${item.id}?tab=timeline`} className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sand-50 sm:px-5">
                      <span className="min-w-0"><span className="block truncate text-sm font-bold text-sand-900">{item.namaProduk}</span><span className="block text-xs text-sand-500">Kabar terakhir {formatTanggal(item.lastUpdate)}</span></span>
                      <span className="shrink-0 text-xs font-bold text-sand-600">{item.hariLalu} hari lalu</span>
                    </Link>
                  </li>
                ))}
              </ul></ScrollList>
            </Card>
          )}
        </div>
      )}

      <section className="space-y-3">
        <SectionTitle title="Ringkasan" action={<Link href="/keuangan" className="text-sm font-bold text-brand-700 hover:text-brand-900">Buka Keuangan</Link>} />
        <FilterBar fields={[
          { type: "select", name: "campaignId", label: "Batch PO", all: "Semua Batch PO", options: campaigns.map((c) => ({ value: c.id, label: c.namaProduk })) },
          { type: "select", name: "status", label: "Status Batch PO", all: "Semua status", options: Object.entries(CAMPAIGN_STATUS_LABEL).map(([value, label]) => ({ value, label })) },
          { type: "period", from: "dateFrom", to: "dateTo", label: "PO dibuka" },
        ]} />
        <StatGrid count={3}>
          <Stat label="Batch PO aktif" value={summary.jumlahKampanyeAktif} note="Belum selesai" icon="tag" href="/pre-orders" />
          <Stat label="Dana masuk" value={formatRupiah(summary.totalCashflow)} note="Pembayaran yang sudah terverifikasi" icon="wallet" tone="good" />
          <Stat label="Laba setelah modal" value={formatRupiah(summary.labaKotor)} note={summary.hppBelumLengkap ? `${summary.hppBelumLengkap} pesanan belum dihitung` : "Penjualan dikurangi harga modal"} icon="trend" tone="good" href="/keuangan" className="col-span-2 sm:col-span-1" />
        </StatGrid>
      </section>

      <Card>
        <CardHeader title="Batch PO aktif" subtitle="Kuota yang sudah terisi" action={summary.activeCampaigns.length > SHOWN_CAMPAIGNS ? <Link href="/pre-orders" className="text-sm font-bold text-brand-700 hover:text-brand-900">Lihat semua ({summary.activeCampaigns.length})</Link> : undefined} />
        {summary.activeCampaigns.length === 0 ? (
          <EmptyState title="Belum ada Batch PO aktif" description="Buat Batch PO baru, atau hapus filter di atas." action={<LinkButton href="/pre-orders/baru">+ Buat Batch PO</LinkButton>} />
        ) : (
          <DataTable
            rows={summary.activeCampaigns.slice(0, SHOWN_CAMPAIGNS)}
            rowKey={(c) => c.id}
            columns={[
              { key: "nama", header: "Batch PO", mobile: "title", cell: (c) => <Link href={`/pre-orders/${c.id}`} className="font-bold text-sand-900 hover:text-brand-700 hover:underline">{c.namaProduk}</Link> },
              { key: "status", header: "Status", mobile: "aside", cell: (c) => <CampaignBadge status={c.status} /> },
              { key: "kuota", header: "Kuota terisi", className: "w-1/3 min-w-40", cell: (c) => <QuotaBar filled={c.terisi} quota={c.kuotaTotal} /> },
            ]}
          />
        )}
      </Card>
    </>
  );
}
