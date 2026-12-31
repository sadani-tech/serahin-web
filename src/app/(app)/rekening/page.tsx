import { redirect } from "next/navigation";
import { ToastFeedback } from "@/components/Toast";
import { api } from "@/lib/api";
import { getSession } from "@/lib/session";
import { PageHeader, Stat, StatGrid } from "@/components/page";
import { BankAccountsTable } from "./BankAccountsTable";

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

export default async function BankAccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const [session, query] = await Promise.all([
    getSession(),
    searchParams,
  ]);
  if (session?.role !== "SELLER") redirect("/dashboard");
  const accounts = await api.get<BankAccount[]>("/seller/bank-accounts");

  const primary = accounts.find((account) => account.isPrimary);

  return (
    <div className="space-y-5">
      <PageHeader title="Rekening" description="Tujuan transfer manual. Buyer bisa menyalin nomornya atau scan foto QRIS yang Anda unggah." />
      <ToastFeedback success={query.success} error={query.error} />
      <StatGrid count={2}>
        <Stat label="Rekening utama" value={primary?.bankName ?? "Belum dipilih"} note={primary ? `${primary.accountNumber} a.n. ${primary.accountHolderName}` : "Pilih satu rekening sebagai utama"} icon="wallet" tone={primary ? "good" : "warn"} />
        <Stat label="Rekening aktif" value={accounts.filter((account) => account.isActive).length} note={`Dari ${accounts.length} rekening tersimpan`} icon="card" />
      </StatGrid>
      <section className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5">
        <BankAccountsTable accounts={accounts} />
        {accounts.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-sand-300 bg-sand-50 p-6 text-center text-sm text-sand-600">Belum ada rekening. Tambahkan rekening pertama supaya Buyer bisa memilih transfer manual.</p>}
      </section>
    </div>
  );
}
