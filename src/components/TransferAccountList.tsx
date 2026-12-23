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
    <ul className="mt-1.5 divide-y divide-sun-200">
      {accounts.map((account) => (
        <li key={account.id} className="flex items-center gap-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">
              {account.accountType === "EWALLET" ? "E-wallet" : "Bank"} {account.bankName}
              {account.isPrimary && <span className="ml-1.5 font-normal opacity-70">utama</span>}
            </p>
            <p className="break-all font-mono text-base font-bold tracking-tight">{account.accountNumber}</p>
            <p className="break-words text-xs">a.n. {account.accountHolderName}</p>
          </div>
          <CopyButton text={account.accountNumber} className="min-h-11 shrink-0 px-4 font-bold" />
        </li>
      ))}
    </ul>
  );
}
