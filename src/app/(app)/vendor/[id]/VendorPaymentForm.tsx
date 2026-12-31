"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { createVendorPayment, type VendorPaymentFormState } from "../actions";

export function VendorPaymentForm({
  vendorId,
  campaigns,
}: {
  vendorId: string;
  campaigns: { id: string; namaProduk: string }[];
}) {
  const action = withUploadGuard(createVendorPayment.bind(null, vendorId));
  const [state, formAction, pending] = useActionState<VendorPaymentFormState, FormData>(action, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state === undefined) {
      const timer = window.setTimeout(() => formRef.current?.reset(), 0);
      return () => window.clearTimeout(timer);
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state?.error && <FormError message={state.error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Batch PO" required>
          <Select name="campaignId" required defaultValue="">
            <option value="" disabled>Pilih Batch PO</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>{c.namaProduk}</option>
            ))}
          </Select>
        </Field>
        <Field label="Jumlah dibayar (Rp)" required>
          <CurrencyInput name="jumlah" required placeholder="0" />
        </Field>
        <Field label="Tanggal bayar" required>
          <Input name="tanggal" type="date" required />
        </Field>
        <FileUploadField name="bukti" label="Bukti transfer (opsional)" />
      </div>
      <Field label="Catatan (opsional)">
        <Textarea name="catatan" rows={2} placeholder="Contoh: transfer tahap 1 dari 2" />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Catat pembayaran"}
        </Button>
      </div>
    </form>
  );
}
