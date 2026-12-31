"use client";

import { useActionState, useState } from "react";
import { Button, Card, CardHeader, Input } from "@/components/ui";
import { ToastFeedback } from "@/components/Toast";
import { prepareUpload, setInputFile, withUploadGuard } from "@/lib/upload";
import { uploadSellerLogoAction } from "./actions";

const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
}

export function LogoForm({ businessName, logoUrl }: { businessName: string; logoUrl: string | null }) {
  const [state, action, pending] = useActionState(withUploadGuard(uploadSellerLogoAction), undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleFile(input: HTMLInputElement) {
    const picked = input.files?.[0];
    setLocalError(null);
    setPreview(null);
    if (!picked) return;
    const { file, error } = LOGO_TYPES.includes(picked.type) ? await prepareUpload(picked) : { error: "Format harus JPG, PNG, atau WEBP." };
    if (input.files?.[0] !== picked) return;
    if (!file) {
      setLocalError(error);
      input.value = "";
      return;
    }
    setInputFile(input, file);
    setPreview(URL.createObjectURL(file));
  }

  const shown = preview ?? logoUrl;

  return (
    <Card>
      <CardHeader title="Logo toko" subtitle="Tampil di halaman toko dan panel Anda." />
      <ToastFeedback error={state?.error} success={state?.success} />
      <form action={action} className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-4">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo Seller bisa dari S3/CDN eksternal
            <img src={shown} alt={businessName} className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-sand-200" />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-extrabold text-brand-700 ring-1 ring-sand-200">
              {initials(businessName)}
            </div>
          )}
          <p className="text-sm leading-6 text-sand-500">JPG, PNG, atau WEBP. Foto otomatis dikompres.</p>
        </div>
        <Input type="file" name="file" aria-label="Pilih logo" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handleFile(e.target)} />
        {localError && <p role="alert" className="text-sm font-bold text-rose-600">{localError}</p>}
        <Button disabled={!preview || !!localError} loading={pending} className="w-full">{pending ? "Mengunggah…" : "Simpan logo"}</Button>
      </form>
    </Card>
  );
}
