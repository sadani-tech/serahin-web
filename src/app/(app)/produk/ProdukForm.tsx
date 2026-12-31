"use client";

import { useActionState, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { FormSection, SaveBar } from "@/components/page";
import { Button, Field, FormError, Input, Textarea } from "@/components/ui";
import { VariantImagesInput } from "@/components/VariantImagesInput";
import { VariantColorsInput } from "@/components/VariantColorsInput";
import type { ProdukFormState } from "./actions";

export function ProdukForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ProdukFormState, formData: FormData) => Promise<ProdukFormState>;
  initial?: {
    nama?: string;
    sku?: string;
    kategori?: string;
    ukuran?: string;
    ukuranPilihan?: string[];
    material?: string;
    deskripsi?: string;
    images?: string[];
    warna?: string[];
  };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [images, setImages] = useState(initial?.images ?? []);
  const [warna, setWarna] = useState(initial?.warna ?? []);
  const [ukuranPilihan, setUkuranPilihan] = useState(initial?.ukuranPilihan ?? []);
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
      <FormSection title="Foto dan pilihan" description="Pembeli memilih ukuran dan warna saat memesan. Kosongkan jika tidak ada pilihan.">
        <div className="space-y-4">
          <VariantImagesInput value={images} onChange={setImages} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pilihan ukuran"><VariantColorsInput kind="ukuran" value={ukuranPilihan} onChange={setUkuranPilihan} /></Field>
            <Field label="Pilihan warna"><VariantColorsInput value={warna} onChange={setWarna} /></Field>
          </div>
        </div>
      </FormSection>
      <input type="hidden" name="imagesJson" value={JSON.stringify(images)} />
      <input type="hidden" name="warnaJson" value={JSON.stringify(warna)} />
      <input type="hidden" name="ukuranPilihanJson" value={JSON.stringify(ukuranPilihan)} />
      <SaveBar><Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : submitLabel}</Button></SaveBar>
    </form>
  );
}
