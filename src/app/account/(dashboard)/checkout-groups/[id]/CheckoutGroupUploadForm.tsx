"use client";

import { startTransition, useActionState } from "react";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { ToastFeedback } from "@/components/Toast";
import { TransferAccountList, type TransferAccount } from "@/components/TransferAccountList";
import { uploadCheckoutGroupPayment } from "../actions";

export type ManualTransferAccount = TransferAccount;

export function CheckoutGroupUploadForm({ checkoutGroupId, manualTransfers }: { checkoutGroupId: string; manualTransfers: ManualTransferAccount[] }) {
  const action = withUploadGuard(uploadCheckoutGroupPayment.bind(null, checkoutGroupId));
  const [state, formAction, pending] = useActionState(action, undefined);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-extrabold text-sand-900">Unggah bukti transfer</h2>
      <p className="mt-1 text-sm text-sand-500">Satu bukti transfer untuk seluruh Batch PO pada checkout gabungan ini.</p>

      {manualTransfers.length > 0 ? (
        <div className="mt-4 rounded-xl bg-brand-50 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-brand-800">Transfer ke rekening Seller</p>
          <TransferAccountList accounts={manualTransfers} />
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-700">Rekening Seller belum tersedia. Hubungi Seller sebelum melakukan transfer.</p>
      )}

      <ToastFeedback error={state?.error} success={state?.success} />
      <form onSubmit={handleSubmit} className="mt-4">
        <FileUploadField name="file" label="Bukti transfer" required />
        <button disabled={pending} className="mt-3 min-h-11 rounded-xl bg-brand-600 px-4 text-sm font-extrabold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">
          {pending ? "Mengunggah…" : "Kirim bukti transfer"}
        </button>
      </form>
    </section>
  );
}
