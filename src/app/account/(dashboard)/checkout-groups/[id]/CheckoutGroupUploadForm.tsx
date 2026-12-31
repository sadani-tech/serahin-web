"use client";

import { startTransition, useActionState } from "react";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { ToastFeedback } from "@/components/Toast";
import { TransferAccountList, type TransferAccount } from "@/components/TransferAccountList";
import { FormSection } from "@/components/page";
import { Button } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { uploadCheckoutGroupPayment } from "../actions";

export type ManualTransferAccount = TransferAccount;

export function CheckoutGroupUploadForm({ checkoutGroupId, manualTransfers, total }: { checkoutGroupId: string; manualTransfers: ManualTransferAccount[]; total: number }) {
  const action = withUploadGuard(uploadCheckoutGroupPayment.bind(null, checkoutGroupId));
  const [state, formAction, pending] = useActionState(action, undefined);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <FormSection title={`Transfer ${formatRupiah(total)}`} description="Satu transfer untuk semua pesanan di atas.">
      <ToastFeedback error={state?.error} success={state?.success} />
      {manualTransfers.length > 0 ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-sand-200 bg-cream-soft p-4"><TransferAccountList accounts={manualTransfers} /></div>
          <FileUploadField name="file" label="Bukti transfer" required />
          <Button type="submit" loading={pending} className="min-h-11 w-full sm:w-auto">Kirim bukti transfer</Button>
        </form>
      ) : (
        <p className="text-sm font-bold text-rose-700">Rekening Seller belum tersedia. Hubungi Seller sebelum transfer.</p>
      )}
    </FormSection>
  );
}
