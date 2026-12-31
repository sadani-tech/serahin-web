"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { deleteBankAccount, saveBankAccount } from "./actions";
import { DeleteBankAccountButton } from "./DeleteBankAccountButton";
import { Pill } from "@/components/page";
import { FileUploadField } from "@/components/FileUploadField";
import { ProductImage } from "@/components/ProductImage";
import { useToast } from "@/components/Toast";
import { Button, FormError, Select } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { withUploadGuard } from "@/lib/upload";

type BankAccount = {
  id: string;
  accountType: "BANK" | "EWALLET";
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  isPrimary: boolean;
  isActive: boolean;
  qrImageUrl: string | null;
};

const inputClass = "mt-1 block min-h-11 w-full rounded-xl border border-sand-300 bg-white px-3 font-normal";
const TYPE_LABEL: Record<BankAccount["accountType"], string> = { BANK: "Bank", EWALLET: "E-wallet" };

function EditForm({ account, onClose, isFirst }: { account?: BankAccount; onClose: () => void; isFirst: boolean }) {
  const [state, formAction, pending] = useActionState(withUploadGuard(saveBankAccount), undefined);
  const toast = useToast();

  useEffect(() => {
    if (!state?.success && !state?.warning) return;
    if (state.warning) toast.warning(state.warning);
    else toast.success(state.success!);
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sekali per hasil simpan
  }, [state]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
      {state?.error && <div className="sm:col-span-2"><FormError message={state.error} /></div>}
      <input type="hidden" name="id" value={account?.id ?? ""} />
      <label className="text-sm font-bold text-sand-700">
        Jenis tujuan
        <Select name="accountType" defaultValue={account?.accountType ?? "BANK"} className={inputClass}>
          <option value="BANK">Bank</option>
          <option value="EWALLET">E-wallet</option>
        </Select>
      </label>
      <label className="text-sm font-bold text-sand-700">
        Bank atau penyedia e-wallet
        <input name="bankName" required minLength={2} maxLength={80} defaultValue={account?.bankName ?? ""} placeholder="Contoh: BCA atau DANA" className={inputClass} />
      </label>
      <label className="text-sm font-bold text-sand-700">
        Nomor rekening
        <input name="accountNumber" required inputMode="numeric" pattern="[0-9 .\-]{5,40}" defaultValue={account?.accountNumber ?? ""} placeholder="Nomor rekening tujuan" className={inputClass} />
      </label>
      <label className="text-sm font-bold text-sand-700">
        Nama pemilik
        <input name="accountHolderName" required minLength={2} maxLength={120} defaultValue={account?.accountHolderName ?? ""} placeholder="Sesuai nama di rekening" className={inputClass} />
      </label>
      <div className="space-y-3 sm:col-span-2">
        {account?.qrImageUrl && (
          <div className="flex items-center gap-4 rounded-xl border border-sand-200 p-3">
            <ProductImage src={account.qrImageUrl} alt={`QRIS ${account.bankName}`} className="h-24 w-24 shrink-0 rounded-lg bg-white object-contain" />
            <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-sand-700"><input type="checkbox" name="removeQr" value="1" /> Hapus foto QRIS ini</label>
          </div>
        )}
        <FileUploadField name="qr" label={account?.qrImageUrl ? "Ganti foto QRIS" : "Foto QRIS (opsional)"} hint="Foto kode QRIS milik rekening ini, supaya Buyer tinggal scan. JPG, PNG, atau WEBP, maks 4 MB." accept="image/jpeg,image/png,image/webp" />
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-sand-700 sm:col-span-2">
        {account?.isPrimary && <input type="hidden" name="isPrimary" value="1" />}
        <input type="checkbox" name="isPrimary" value="1" defaultChecked={account?.isPrimary ?? isFirst} disabled={account?.isPrimary} />
        {account?.isPrimary ? "Rekening utama (pilih rekening lain untuk mengganti)" : "Jadikan rekening utama"}
      </label>
      {account && <label className="flex items-center gap-2 text-sm font-bold text-sand-700 sm:col-span-2"><input type="checkbox" name="isActive" value="1" defaultChecked={account.isActive} /> Tampilkan ke Buyer (aktif)</label>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="ghost" onClick={onClose} className="min-h-11">Batal</Button>
        <Button type="submit" loading={pending} className="min-h-11">{account ? "Simpan perubahan" : "Tambah rekening"}</Button>
      </div>
    </form>
  );
}

function Badges({ account }: { account: BankAccount }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Pill>{TYPE_LABEL[account.accountType]}</Pill>
      {account.isPrimary && <Pill tone="warn">Utama</Pill>}
      {account.qrImageUrl && <Pill tone="info">QRIS terpasang</Pill>}
      <Pill tone={account.isActive ? "good" : "muted"}>{account.isActive ? "Aktif" : "Nonaktif"}</Pill>
    </span>
  );
}

export function BankAccountsTable({ accounts }: { accounts: BankAccount[] }) {
  const [editingId, setEditingId] = useState<string | null | "new">(null);
  const editingAccount = accounts.find((account) => account.id === editingId);

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><h2 className="text-lg font-extrabold text-sand-900">Daftar rekening</h2><button type="button" onClick={() => setEditingId("new")} className="min-h-11 rounded-full bg-brand-600 px-5 text-sm font-extrabold text-white">+ Tambah rekening</button></div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {accounts.map((account) => (
          <li key={account.id} className={`min-w-0 rounded-2xl border p-4 ${account.isPrimary ? "border-brand-300 bg-brand-50/50" : "border-sand-200 bg-white"}`}>
              <div className="flex flex-col gap-4">
                <div className="min-w-0">
                  <div className="mb-3"><Badges account={account} /></div>
                  <p className="text-lg font-extrabold text-sand-900">{account.bankName}</p>
                  <p className="mt-1 break-all font-mono text-sm text-sand-700">{account.accountNumber}</p>
                  <p className="mt-3 text-xs text-sand-500">Atas nama</p><p className="font-bold text-sand-800">{account.accountHolderName}</p>
                </div>
                <div className="flex items-center gap-2 border-t border-sand-200 pt-3">
                  <button onClick={() => setEditingId(account.id)} className="min-h-10 flex-1 rounded-full border border-brand-300 px-3 text-sm font-bold text-brand-700">
                    Ubah
                  </button>
                  <DeleteBankAccountButton action={deleteBankAccount.bind(null, account.id)} />
                </div>
              </div>
          </li>
        ))}
      </ul>
      {editingId && <WorkspaceDialog title={editingAccount ? `Ubah ${editingAccount.bankName}` : "Tambah rekening"} onClose={() => setEditingId(null)}><p className="mb-5 text-sm leading-6 text-sand-600">{editingAccount ? "Perubahan rekening aktif akan terlihat saat Buyer memilih transfer manual." : "Pastikan nomor dan nama pemilik sesuai agar Buyer dapat mentransfer dengan benar."}</p><EditForm key={editingId} account={editingAccount} isFirst={accounts.length === 0} onClose={() => setEditingId(null)} /></WorkspaceDialog>}
    </>
  );
}
