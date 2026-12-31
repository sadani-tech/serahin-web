"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { ProductImage } from "@/components/ProductImage";
import { formatRupiah } from "@/lib/format";

export type TransferAccount = {
  id: string;
  accountType: "BANK" | "EWALLET";
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  isPrimary: boolean;
  /** Foto kode QRIS statis milik Seller, bila diunggah. */
  qrImageUrl?: string | null;
};

/** Keterangan pilihan "Transfer manual". */
export function transferHint(accounts: TransferAccount[] | undefined) {
  return `${accounts?.some((account) => account.qrImageUrl) ? "Scan QRIS toko atau transfer ke rekeningnya" : "Transfer ke rekening Seller"}, lalu unggah bukti.`;
}

type Method = "QRIS" | "NUMBER";
const METHODS: { value: Method; label: string }[] = [{ value: "QRIS", label: "QRIS toko" }, { value: "NUMBER", label: "Nomor rekening" }];

/** Tujuan transfer manual: scan QRIS Seller bila ada, atau salin nomor rekeningnya. */
export function TransferAccountList({ accounts, amount }: { accounts: TransferAccount[]; amount?: number }) {
  const withQr = accounts.filter((account) => account.qrImageUrl);
  const [method, setMethod] = useState<Method>("QRIS");
  return (
    <div className="rounded-xl border border-sand-200 bg-cream-soft p-4">
      {withQr.length > 0 && (
        <div role="group" aria-label="Cara transfer" className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-sand-200 bg-white p-1">
          {METHODS.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={method === value} onClick={() => setMethod(value)} className={`min-h-10 rounded-full px-2 text-sm font-bold transition ${method === value ? "bg-brand-600 text-white" : "text-sand-600 hover:bg-sand-50"}`}>{label}</button>
          ))}
        </div>
      )}
      {withQr.length > 0 && method === "QRIS" ? (
        <div className="space-y-5">
          {withQr.map((account) => <QrisCode key={account.id} account={account} src={account.qrImageUrl!} />)}
          <p className="text-sm leading-6 text-sand-600">
            Scan dari aplikasi bank atau e-wallet{amount ? <>, lalu isi nominal <b className="text-sand-900">{formatRupiah(amount)}</b></> : ""}. Bayar dari HP ini? Simpan gambarnya, lalu pilih dari galeri di menu scan.
          </p>
        </div>
      ) : <AccountNumbers accounts={accounts} />}
    </div>
  );
}

function QrisCode({ account, src }: { account: TransferAccount; src: string }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="text-center">
      <button type="button" onClick={() => setPreview(true)} aria-label={`Perbesar QRIS ${account.accountHolderName}`} className="mx-auto block max-w-full overflow-hidden rounded-xl border border-sand-200 bg-white p-2">
        <ProductImage src={src} alt={`Kode QRIS ${account.bankName} a.n. ${account.accountHolderName}`} className="max-h-80 w-64 max-w-full object-contain" />
      </button>
      <p className="mt-2 break-words text-sm text-sand-600">{account.bankName}, a.n. <b className="text-sand-900">{account.accountHolderName}</b></p>
      <a href={sameOrigin(src)} download={`QRIS ${account.accountHolderName}${src.match(/\.\w+$/)?.[0] ?? ""}`} className="mt-1 inline-flex min-h-10 items-center text-sm font-bold text-brand-700 hover:underline">Simpan gambar</a>
      {preview && <ImagePreviewModal images={[src]} title={`QRIS ${account.accountHolderName}`} onClose={() => setPreview(false)} />}
    </div>
  );
}

/** Browser hanya menyimpan file dari alamat yang sama; unggahan juga tersedia lewat rewrites di next.config.ts. */
function sameOrigin(src: string) {
  const path = src.replace(/^https?:\/\/[^/]+/, "");
  return /^\/(uploads|storage\/public)\//.test(path) ? path : src;
}

/** Nama pemilik ditulis utuh karena Buyer mencocokkannya dengan nama yang
 * muncul di aplikasi bank. */
function AccountNumbers({ accounts }: { accounts: TransferAccount[] }) {
  return (
    <ul className="divide-y divide-sand-200">
      {accounts.map((account) => (
        <li key={account.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-sand-600">
              {account.accountType === "EWALLET" ? "E-wallet" : "Bank"} {account.bankName}
              {account.isPrimary && accounts.length > 1 && " (utama)"}
            </p>
            <p className="break-all text-lg font-extrabold tabular-nums text-sand-900">{account.accountNumber}</p>
            <p className="break-words text-sm text-sand-600">a.n. {account.accountHolderName}</p>
          </div>
          <CopyButton text={account.accountNumber} className="min-h-11 shrink-0 px-4 font-bold" />
        </li>
      ))}
    </ul>
  );
}
