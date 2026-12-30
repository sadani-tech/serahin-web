import Link from "next/link";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Card, CardHeader, EmptyState, Input, ScrollList, Select } from "@/components/ui";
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
  ordersWithIncompleteHpp: { orderId: string; kampanye: string; totalNilaiPesanan: number }[];
  perKampanye: { kampanye: string; jumlahTransaksi: number; totalTerverifikasi: number; totalNilaiPesanan: number; totalHpp: number; labaSetelahHpp: number; danaPembatalanDitahan: number; biaya: number; pemasukanLain: number; labaBersih: number }[];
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
  ["cashflow", "Gambaran keuangan"],
  ["ringkasan", "Per Batch PO"],
  ["biaya", "Biaya & penyesuaian"],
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

  const tabHref = (t: Tab) => {
    const p = new URLSearchParams();
    p.set("tab", t);
    if (sp.campaign) p.set("campaign", sp.campaign);
    if (sp.from) p.set("from", sp.from);
    if (sp.to) p.set("to", sp.to);
    return `/keuangan?${p.toString()}`;
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-brand-100">Kinerja toko</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          Keuangan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-brand-50">
          Pantau nilai pesanan, laba bersih setelah HPP dan biaya, serta tagihan Buyer yang belum lunas dalam satu tempat.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <FinanceMetric label="Nilai pesanan" value={formatRupiah(summary.totalNilaiPesanan)} note="Total pesanan pada filter terpilih" />
        <FinanceMetric label="Laba bersih" value={formatRupiah(summary.labaBersih)} note="Setelah HPP, refund, dan biaya yang dicatat" tone="green" />
        <FinanceMetric label="Belum dilunasi Buyer" value={formatRupiah(totalPiutang)} note={`${piutang.length} pesanan memiliki sisa tagihan`} tone="amber" />
      </div>

      {/* Filter (PRD v2.3.8 §3.4 — rentang tanggal custom), berlaku untuk semua sub-tab */}
      <Card className="p-4">
        <form className="grid grid-cols-2 gap-3 sm:flex sm:flex-row sm:flex-wrap sm:items-end">
          <input type="hidden" name="tab" value={tab} />
          <div className="col-span-2 sm:col-auto sm:w-56">
            <label className="mb-1 block text-xs font-medium text-sand-500">Batch PO</label>
            <Select name="campaign" defaultValue={sp.campaign ?? ""} className="w-full py-1.5">
              <option value="">Semua</option>
              {campaignList.map((c) => (
                <option key={c.id} value={c.id}>{c.namaProduk}</option>
              ))}
            </Select>
          </div>
          <div className="col-span-1 sm:col-auto">
            <label className="mb-1 block text-xs font-medium text-sand-500">Dari tanggal</label>
            <Input type="date" name="from" defaultValue={sp.from ?? ""} />
          </div>
          <div className="col-span-1 sm:col-auto">
            <label className="mb-1 block text-xs font-medium text-sand-500">Sampai tanggal</label>
            <Input type="date" name="to" defaultValue={sp.to ?? ""} />
          </div>
          <button type="submit" className="col-span-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 sm:col-auto">
            Terapkan
          </button>
        </form>
      </Card>

      {/* Sub-tab, supaya cashflow/ringkasan/piutang tidak tampil sekaligus */}
      <nav aria-label="Bagian keuangan" className="flex gap-1 overflow-x-auto border-b border-sand-200">
        {TABS.map(([t, label]) => (
          <Link
            key={t}
            href={tabHref(t)}
            className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 py-2 text-sm font-bold transition ${
              tab === t
                ? "border-brand-500 text-sand-900"
                : "border-transparent text-sand-500 hover:text-sand-700"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "cashflow" && (
        <div className="space-y-6">
          {/* Laba Bersih Riil (PRD v2.3.8 §3.1/§5.1, §5.3/§5.4) */}
          <Card>
            <CardHeader title="Laba bersih" subtitle="Dari pesanan dengan pembayaran terverifikasi dan HPP lengkap" />
            <dl className="divide-y divide-sand-100 text-sm">
              <ProfitLine label="Nilai pesanan" value={summary.totalNilaiPesanan} />
              <ProfitLine label="HPP" value={-summary.totalHpp} />
              <ProfitLine label="Margin setelah HPP" value={summary.labaSetelahHpp} strong />
              {summary.danaPembatalanDitahan !== 0 && <ProfitLine label="Dana pesanan batal yang tidak dikembalikan" note={`Setelah refund ${formatRupiah(summary.totalRefund)}`} value={summary.danaPembatalanDitahan} />}
              {summary.biayaPerKategori.map((row) => <ProfitLine key={row.kategori} label={row.label} value={row.kategori === "OTHER_INCOME" ? row.jumlah : -row.jumlah} />)}
              <ProfitLine label="Laba bersih" value={summary.labaBersih} strong total />
            </dl>
            <p className="border-t border-sand-100 bg-sand-50 px-5 py-4 text-sm leading-6 text-sand-600">Biaya hanya terhitung jika dicatat di tab <Link href={tabHref("biaya")} className="font-bold text-brand-700 underline">Biaya &amp; penyesuaian</Link>. Pesanan batal tidak masuk nilai pesanan maupun HPP.</p>
          </Card>

          {summary.refundBelumDicatat.length > 0 && (
            <Card className="border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-bold text-amber-900">{summary.refundBelumDicatat.length} pesanan batal belum dicatat refund-nya</p>
              <p className="mt-1 text-sm text-amber-800">Dananya belum dihitung sebagai laba. Buka pesanan, lalu catat nominal yang dikembalikan.</p>
              <ScrollList className="mt-3 divide-y divide-amber-100 rounded-lg bg-white/60" maxRows={10} rowHeight={2.75}>
                {summary.refundBelumDicatat.map((o) => (
                  <Link key={o.orderId} href={`/pesanan/${o.orderId}#refund`} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-white">
                    <span className="min-w-0 truncate font-semibold text-brand-700">{o.namaPembeli} · {o.kampanye}</span>
                    <span className="shrink-0 font-semibold text-sand-900">{formatRupiah(o.dibayar)}</span>
                  </Link>
                ))}
              </ScrollList>
            </Card>
          )}

          {summary.hppBelumLengkap > 0 && (
            <Card className="border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-bold text-amber-900">
                {summary.hppBelumLengkap} pesanan belum masuk ke total laba di atas karena HPP belum lengkap
              </p>
              <p className="mt-1 text-xs text-amber-700">
                Nilainya TIDAK dihilangkan — lengkapi Harga Pokok Penjualan (HPP) produk pada Batch PO terkait, lalu pesanan ini akan otomatis masuk ke perhitungan.
              </p>
              <ScrollList className="mt-3 divide-y divide-amber-100 rounded-lg bg-white/60" maxRows={10} rowHeight={2.75}>
                {summary.ordersWithIncompleteHpp.map((o) => (
                  <div key={o.orderId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="text-sand-700">{o.kampanye} · #{o.orderId.slice(0, 8)}</span>
                    <span className="font-semibold text-sand-900">{formatRupiah(o.totalNilaiPesanan)}</span>
                  </div>
                ))}
              </ScrollList>
            </Card>
          )}
        </div>
      )}

      {tab === "ringkasan" && (
        <Card>
          <CardHeader title="Rincian per Batch PO" />
          {summary.perKampanye.length === 0 ? (
            <EmptyState title="Belum ada data pada periode ini" />
          ) : (
            <>
            <div className="divide-y divide-sand-100 md:hidden">{summary.perKampanye.map((row) => <article key={row.kampanye} className="space-y-3 p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-bold text-sand-900">{row.kampanye}</h3><p className="text-xs text-sand-500">{row.jumlahTransaksi} transaksi</p></div><strong className="shrink-0 text-right text-sm text-emerald-700">{formatRupiah(row.labaBersih)}<small className="block font-normal text-sand-500">Laba bersih</small></strong></div><div className="grid grid-cols-3 gap-2 rounded-xl bg-sand-50 p-3 text-xs"><div className="min-w-0"><p className="text-sand-500">Nilai pesanan</p><b className="mt-1 block break-all text-sand-900">{formatRupiah(row.totalNilaiPesanan)}</b></div><div className="min-w-0"><p className="text-sand-500">HPP</p><b className="mt-1 block break-all text-sand-900">{formatRupiah(row.totalHpp)}</b></div><div className="min-w-0"><p className="text-sand-500">Biaya</p><b className="mt-1 block break-all text-sand-900">{formatRupiah(row.biaya)}</b></div></div></article>)}</div>
            <ScrollList className="hidden overflow-x-auto md:block" maxRows={10} rowHeight={3.5}>
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-sand-200 text-left text-xs uppercase tracking-wide text-sand-500">
                    <th className="px-5 py-3 font-medium">Batch PO</th>
                    <th className="px-5 py-3 text-right font-medium">Transaksi</th>
                    <th className="px-5 py-3 text-right font-medium">Nilai Pesanan</th>
                    <th className="px-5 py-3 text-right font-medium">HPP</th>
                    <th className="px-5 py-3 text-right font-medium">Biaya</th>
                    <th className="px-5 py-3 text-right font-medium" title="Margin setelah HPP, ditambah pemasukan lain dan dana pesanan batal, dikurangi biaya">Laba bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {summary.perKampanye.map((row) => (
                    <tr key={row.kampanye} className="hover:bg-sand-50">
                      <td className="px-5 py-3 font-medium text-sand-900">{row.kampanye}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-sand-600">{row.jumlahTransaksi}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-sand-700">{formatRupiah(row.totalNilaiPesanan)}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-amber-700">{formatRupiah(row.totalHpp)}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-sand-700">{formatRupiah(row.biaya)}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-emerald-700">{formatRupiah(row.labaBersih)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollList>
            </>
          )}
        </Card>
      )}

      {tab === "biaya" && <Adjustments rows={adjustments} campaigns={campaignList} today={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())} selected={sp.campaign} />}

      {tab === "piutang" && (
        // Piutang Buyer (PRD v2.3.8 §5.5) — terpisah, bukan pengurang laba
        <Card>
          <CardHeader
            title="Piutang Buyer"
            subtitle={`Total sisa piutang: ${formatRupiah(totalPiutang)}`}
          />
          {piutang.length === 0 ? (
            <EmptyState title="Tidak ada piutang buyer pada periode ini" />
          ) : (
            <>
            <div className="divide-y divide-sand-100 md:hidden">{piutang.map((row) => <article key={row.orderId} className="space-y-3 p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><Link href={`/pesanan/${row.orderId}`} className="font-bold text-brand-700">{row.buyerNameSnapshot}</Link><p className="truncate text-xs text-sand-500">{row.kampanye}</p></div><strong className="shrink-0 text-sm text-rose-700">{formatRupiah(row.sisaPiutang)}</strong></div><div className="h-2 overflow-hidden rounded-full bg-sand-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${row.totalPesanan > 0 ? Math.min(100, Math.max(0, row.totalDibayar / row.totalPesanan * 100)) : 0}%` }} /></div><p className="text-xs text-sand-500">Dibayar {formatRupiah(row.totalDibayar)} dari {formatRupiah(row.totalPesanan)}</p></article>)}</div>
            <ScrollList className="hidden overflow-x-auto md:block" maxRows={10} rowHeight={3.5}>
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-sand-200 text-left text-xs uppercase tracking-wide text-sand-500">
                    <th className="px-5 py-3 font-medium">Pesanan</th>
                    <th className="px-5 py-3 font-medium">Batch PO</th>
                    <th className="px-5 py-3 text-right font-medium">Total Pesanan</th>
                    <th className="px-5 py-3 text-right font-medium">Sudah Dibayar</th>
                    <th className="px-5 py-3 text-right font-medium">Sisa Piutang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {piutang.map((row) => (
                    <tr key={row.orderId} className="hover:bg-sand-50">
                      <td className="px-5 py-3">
                        <Link href={`/pesanan/${row.orderId}`} className="font-medium text-brand-700 hover:underline">
                          {row.buyerNameSnapshot}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-sand-600">{row.kampanye}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-sand-700">{formatRupiah(row.totalPesanan)}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-sand-700">{formatRupiah(row.totalDibayar)}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-rose-700">{formatRupiah(row.sisaPiutang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollList>
            </>
          )}
        </Card>
      )}
    </div>
  );
}

function ProfitLine({ label, note, value, strong, total }: { label: string; note?: string; value: number; strong?: boolean; total?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 px-5 py-3 ${total ? "bg-emerald-50" : ""}`}>
      <dt className={strong ? "font-bold text-sand-900" : "text-sand-600"}>{label}{note && <span className="block text-xs text-sand-500">{note}</span>}</dt>
      <dd className={`shrink-0 tabular-nums ${total ? "text-lg font-extrabold" : "font-semibold"} ${value < 0 ? "text-rose-700" : total ? "text-emerald-700" : "text-sand-900"}`}>{value < 0 ? "− " : ""}{formatRupiah(Math.abs(value))}</dd>
    </div>
  );
}

function FinanceMetric({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "green" | "amber" }) {
  return <div className="min-w-0 rounded-2xl border border-sand-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-sand-500">{label}</p><p className={`mt-2 break-all text-2xl font-extrabold sm:text-3xl ${tone === "green" ? "text-emerald-700" : tone === "amber" ? "text-amber-700" : "text-sand-900"}`}>{value}</p><p className="mt-2 text-xs leading-5 text-sand-500">{note}</p></div>;
}
