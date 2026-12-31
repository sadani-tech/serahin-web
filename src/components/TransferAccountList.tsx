import { CopyButton } from "@/components/CopyButton";

export type TransferAccount = {
  id: string;
  accountType: "BANK" | "EWALLET";
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  isPrimary: boolean;
};

/** Rekening tujuan Seller. Nama pemilik ditulis utuh karena Buyer
 * mencocokkannya dengan nama yang muncul di aplikasi bank. */
export function TransferAccountList({ accounts }: { accounts: TransferAccount[] }) {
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
