"use client";

import { useActionState, useRef, useState } from "react";
import { Button, Card, CardHeader, Input } from "@/components/ui";
import { ToastFeedback } from "@/components/Toast";
import { uploadSellerLogoAction } from "./actions";

const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
}

export function LogoForm({ businessName, logoUrl }: { businessName: string; logoUrl: string | null }) {
  const [state, action, pending] = useActionState(uploadSellerLogoAction, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    setLocalError(null);
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      setPreview(null);
      setLocalError("Format harus JPG, PNG, atau WEBP.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      setPreview(null);
      setLocalError("Ukuran file maksimal 2 MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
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
          <p className="text-sm leading-6 text-sand-500">JPG, PNG, atau WEBP, maksimal 2 MB.</p>
        </div>
        <Input ref={inputRef} type="file" name="file" aria-label="Pilih logo" accept="image/jpeg,image/png,image/webp" onChange={(e) => handleFile(e.target.files?.[0])} />
        {localError && <p role="alert" className="text-sm font-bold text-rose-600">{localError}</p>}
        <Button disabled={!preview || !!localError} loading={pending} className="w-full">{pending ? "Mengunggah…" : "Simpan logo"}</Button>
      </form>
    </Card>
  );
}
