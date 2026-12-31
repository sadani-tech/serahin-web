"use client";

import { OptionCard } from "@/components/buyer/OptionCard";
import { TransferAccountList, transferHint, type TransferAccount } from "@/components/TransferAccountList";

export type PortalChannel = "GATEWAY" | "MANUAL_TRANSFER";
export type LegacyTransfer = { bankName: string | null; accountNumber: string | null; accountHolderName: string | null } | null;

/** Rekening untuk ditampilkan; data lama hanya punya satu rekening tanpa id. */
export function transferAccounts(accounts: TransferAccount[] | undefined, legacy: LegacyTransfer | undefined): TransferAccount[] {
  if (accounts?.length) return accounts;
  if (!legacy?.bankName || !legacy.accountNumber || !legacy.accountHolderName) return [];
  return [{ id: legacy.accountNumber, accountType: "BANK", bankName: legacy.bankName, accountNumber: legacy.accountNumber, accountHolderName: legacy.accountHolderName, isPrimary: true }];
}

/** Pilihan QRIS/VA atau transfer manual, sama untuk DP dan pelunasan. */
export function ChannelOptions({ channel, onChange, gatewayAvailable, accounts }: { channel: PortalChannel; onChange: (channel: PortalChannel) => void; gatewayAvailable: boolean; accounts: TransferAccount[] }) {
  const manualReady = accounts.length > 0;
  if (!gatewayAvailable && !manualReady) {
    return <p className="text-sm font-bold text-rose-700">Belum ada cara bayar yang aktif. Hubungi Seller sebelum mengirim uang.</p>;
  }
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-bold text-sand-900">Cara bayar</legend>
      {gatewayAvailable && <OptionCard name="paymentChannel" value="GATEWAY" checked={channel === "GATEWAY"} onSelect={() => onChange("GATEWAY")} title="QRIS atau Virtual Account" description="Langsung terkonfirmasi, tanpa unggah bukti." />}
      {manualReady && <OptionCard name="paymentChannel" value="MANUAL_TRANSFER" checked={channel === "MANUAL_TRANSFER"} onSelect={() => onChange("MANUAL_TRANSFER")} title="Transfer manual" description={transferHint(accounts)} />}
    </fieldset>
  );
}

export function TransferBox({ accounts, amount }: { accounts: TransferAccount[]; amount?: number }) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-sand-900">Transfer ke Seller</p>
      <TransferAccountList accounts={accounts} amount={amount} />
    </div>
  );
}
