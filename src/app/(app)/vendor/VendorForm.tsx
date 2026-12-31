"use client";

import { useActionState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { Button, Card, Field, FormError, Input, Textarea } from "@/components/ui";
import type { VendorFormState } from "./actions";

export function VendorForm({
  action,
  initial,
  submitLabel,
}: {
  action: (
    prev: VendorFormState,
    formData: FormData,
  ) => Promise<VendorFormState>;
  initial?: {
    nama?: string;
    kontak?: string;
    spesialisasi?: string;
    catatanUmum?: string;
    pricelist?: string;
  };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama vendor" required>
            <Input name="nama" defaultValue={initial?.nama} required placeholder="Contoh: Konveksi Jaya" />
          </Field>
          <Field label="Kontak">
            <Input name="kontak" defaultValue={initial?.kontak} placeholder="Nomor WhatsApp atau email" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Spesialisasi">
              <Input
                name="spesialisasi"
                defaultValue={initial?.spesialisasi}
                placeholder="Contoh: kaos dan jaket sablon"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Catatan umum">
              <Textarea
                name="catatanUmum"
                defaultValue={initial?.catatanUmum}
                rows={3}
                placeholder="Hal yang perlu diingat tentang vendor ini"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Daftar harga">
              <Textarea
                name="pricelist"
                defaultValue={initial?.pricelist}
                rows={4}
                placeholder="Salin dari WhatsApp atau email vendor"
              />
            </Field>
          </div>
        </div>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
