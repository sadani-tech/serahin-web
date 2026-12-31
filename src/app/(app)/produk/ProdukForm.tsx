"use client";

import { useActionState, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { FormSection, SaveBar } from "@/components/page";
import { Button, Field, FormError, Input, Textarea } from "@/components/ui";
import { ProductOptionsSection, type ProductOptionValues } from "@/components/ProductOptionsSection";
import type { ProdukFormState } from "./actions";

export type ProdukFormValues = ProductOptionValues & {
  nama?: string;
  sku?: string;
  kategori?: string;
  ukuran?: string;
  material?: string;
  deskripsi?: string;
};

export function ProdukForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ProdukFormState, formData: FormData) => Promise<ProdukFormState>;
  initial?: ProdukFormValues;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [uploading, setUploading] = useState(0);
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <FormError message={state.error} />}
      <FormSection title="Informasi produk" description="Harga dan kuota diisi saat produk ini dipakai di Batch PO.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nama produk" required><Input name="nama" defaultValue={initial?.nama} required placeholder="Contoh: Inner Polka Hitam" /></Field></div>
          <Field label="Kategori"><Input name="kategori" defaultValue={initial?.kategori} placeholder="Contoh: Inner" /></Field>
          <Field label="Bahan"><Input name="material" defaultValue={initial?.material} placeholder="Contoh: Katun" /></Field>
          <Field label="Keterangan ukuran" hint="Untuk produk dengan satu ukuran saja."><Input name="ukuran" defaultValue={initial?.ukuran} placeholder="Contoh: All Size" /></Field>
          <Field label="Kode produk (SKU)"><Input name="sku" defaultValue={initial?.sku} placeholder="Opsional" /></Field>
          <div className="sm:col-span-2"><Field label="Deskripsi"><Textarea name="deskripsi" defaultValue={initial?.deskripsi} rows={4} placeholder="Ceritakan singkat tentang produknya" /></Field></div>
        </div>
      </FormSection>
      <ProductOptionsSection initial={initial} onUploading={(change) => setUploading((count) => count + change)} />
      <SaveBar><Button type="submit" disabled={pending || uploading > 0}>{pending ? "Menyimpan…" : uploading > 0 ? "Mengunggah foto…" : submitLabel}</Button></SaveBar>
    </form>
  );
}
