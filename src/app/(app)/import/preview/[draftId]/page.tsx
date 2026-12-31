import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { DataTable, PageHeader } from "@/components/page";
import { Card, CardHeader } from "@/components/ui";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_SCHEME_LABEL, PAYMENT_TYPE_LABEL } from "@/lib/domain";
import { IMPORT_MODE_LABEL } from "@/lib/import-labels";
import type { ImportMode, OrderStatus, PaymentType } from "@/lib/types";
import { ConfirmBar } from "./ConfirmBar";

export const dynamic = "force-dynamic";

type Validation = {
  ringkasan: { pesananValid: number; pesananError: number };
  kuotaWarnings: string[];
  kampanye: {
    errors: string[];
    namaProduk: string;
    harga: number;
    tanggalBuka: string | null;
    tanggalTutup: string | null;
    paymentScheme: string;
  } | null;
  varian: { namaVarian: string; harga: number; kuotaMaks: number; errors: string[] }[];
  pesanan: {
    idRef: string;
    namaPembeli: string;
    kontak: string;
    status: OrderStatus;
    errors: string[];
    warnings: string[];
  }[];
  items: {
    idRefPesanan: string;
    varianInput: string;
    jumlah: number;
    hargaSaatPesan: number;
    errors: string[];
  }[];
  pembayaran: {
    idRefPesanan: string;
    jenis: PaymentType | null;
    jumlah: number | null;
    tanggal: string | null;
    errors: string[];
  }[];
};

export default async function ImportPreviewPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  const { draftId } = await params;

  let res: {
    draft: { mode: ImportMode; namaFile: string; targetNama: string | null };
    validation: Validation;
  };
  try {
    res = await api.get(`/import/draft/${draftId}/preview`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const { draft, validation: v } = res;
  const targetNama = draft.targetNama;

  return (
    <div className="space-y-5">
      <PageHeader back={{ href: "/import", label: "Impor data lama" }} title="Periksa isi file" description={`${draft.namaFile} · ${IMPORT_MODE_LABEL[draft.mode]}${targetNama ? ` · ${targetNama}` : ""}`} />

      <ConfirmBar
        draftId={draftId}
        pesananValid={v.ringkasan.pesananValid}
        pesananError={v.ringkasan.pesananError}
        bisaKonfirmasi={v.ringkasan.pesananValid > 0}
      />

      {v.kuotaWarnings.length > 0 && (
        <div className="rounded-2xl border border-sun-300 bg-sun-50 px-4 py-3 text-sm text-sand-800">
          <p className="font-bold">Kuota terlampaui, tetapi data tetap bisa diimpor:</p>
          <ul className="mt-1 list-inside list-disc">{v.kuotaWarnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
      )}

      {/* Kampanye (Mode A) */}
      {v.kampanye && (
        <Card>
          <CardHeader title="Batch PO" />
          <div className="px-4 py-4 text-sm sm:px-5">
            {v.kampanye.errors.length > 0 && (
              <p className="mb-2 font-bold text-rose-700">
                {v.kampanye.errors.join(", ")}
              </p>
            )}
            <p className="font-medium text-sand-900">{v.kampanye.namaProduk}</p>
            <p className="text-sand-600">
              {formatRupiah(v.kampanye.harga)} ·{" "}
              {formatTanggal(v.kampanye.tanggalBuka)} –{" "}
              {formatTanggal(v.kampanye.tanggalTutup)} · {PAYMENT_SCHEME_LABEL[v.kampanye.paymentScheme as keyof typeof PAYMENT_SCHEME_LABEL] ?? v.kampanye.paymentScheme}
            </p>
          </div>
        </Card>
      )}

      {/* Varian (Mode A) */}
      {v.varian.length > 0 && (
        <Card>
          <CardHeader title={`Varian (${v.varian.length})`} />
          <PreviewTable
            head={["Nama varian", "Harga", "Kuota"]}
            rows={v.varian.map((x) => ({
              cells: [x.namaVarian, formatRupiah(x.harga), String(x.kuotaMaks)],
              error: x.errors.join(", "),
            }))}
          />
        </Card>
      )}

      {/* Pesanan (header) */}
      <Card>
        <CardHeader
          title={`Pesanan (${v.pesanan.length})`}
          subtitle="Baris bermasalah dilewati saat diimpor."
        />
        <PreviewTable
          head={["Nomor", "Nama", "Kontak", "Status"]}
          rows={v.pesanan.map((p) => ({
            cells: [
              p.idRef,
              p.namaPembeli || "—",
              p.kontak || "—",
              ORDER_STATUS_LABEL[p.status],
            ],
            error: p.errors.join(", "),
            warning: p.warnings.join(", "),
          }))}
        />
      </Card>

      {/* Item Pesanan (keranjang) */}
      <Card>
        <CardHeader title={`Isi pesanan (${v.items.length})`} />
        <PreviewTable
          head={["Nomor pesanan", "Varian", "Jumlah", "Harga"]}
          rows={v.items.map((it) => ({
            cells: [
              it.idRefPesanan || "—",
              it.varianInput || "—",
              String(it.jumlah),
              formatRupiah(it.hargaSaatPesan),
            ],
            error: it.errors.join(", "),
          }))}
        />
      </Card>

      {/* Pembayaran */}
      <Card>
        <CardHeader title={`Pembayaran (${v.pembayaran.length})`} />
        <PreviewTable
          head={["Nomor pesanan", "Jenis", "Jumlah", "Tanggal"]}
          rows={v.pembayaran.map((p) => ({
            cells: [
              p.idRefPesanan || "—",
              p.jenis ? PAYMENT_TYPE_LABEL[p.jenis] : "—",
              p.jumlah != null ? formatRupiah(p.jumlah) : "—",
              formatTanggal(p.tanggal),
            ],
            error: p.errors.join(", "),
          }))}
        />
      </Card>
    </div>
  );
}

function PreviewTable({ head, rows }: { head: string[]; rows: { cells: string[]; error?: string; warning?: string }[] }) {
  if (rows.length === 0) return <p className="px-4 py-6 text-sm text-sand-500 sm:px-5">Tidak ada data.</p>;
  return (
    <DataTable
      rows={rows.map((row, index) => ({ ...row, index }))}
      rowKey={(row) => String(row.index)}
      flagged={(row) => !!row.error || !!row.warning}
      columns={[
        ...head.map((header, index) => ({ key: header, header, mobile: index === 0 ? ("title" as const) : ("field" as const), cell: (row: { cells: string[] }) => index === 0 ? <b className="text-sand-900">{row.cells[index]}</b> : row.cells[index] })),
        { key: "hasil", header: "Hasil", cell: (row) => row.error ? <span className="font-bold text-rose-700">Dilewati: {row.error}</span> : row.warning ? <span className="text-accent-700">{row.warning}</span> : <span className="text-brand-700">Siap diimpor</span> },
      ]}
    />
  );
}
