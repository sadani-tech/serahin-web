"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { changeBuyerPasswordAction, updateBuyerProfileAction, uploadBuyerAvatarAction } from "@/lib/buyer-auth-actions";
import { prepareUpload, setInputFile, withUploadGuard } from "@/lib/upload";
import { PasswordInput } from "@/components/PasswordInput";
import { ToastFeedback } from "@/components/Toast";
import { Button, Card, CardHeader, Field, Input, LinkButton } from "@/components/ui";

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Profile = { name: string; email: string | null; phone: string | null; hasPassword: boolean; avatarUrl: string | null };

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
}

/** Foto profil: pilih file, lihat hasilnya, baru simpan. */
export function AvatarForm({ name, email, avatarUrl }: { name: string; email: string | null; avatarUrl: string | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof uploadBuyerAvatarAction>>, form: FormData) => {
    const result = await withUploadGuard(uploadBuyerAvatarAction)(previous, form);
    // Isian file dikosongkan React setelah terkirim, jadi pratinjaunya ikut dibuang.
    setPreview(null);
    return result;
  }, undefined);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function handleFile(input: HTMLInputElement) {
    const picked = input.files?.[0];
    setLocalError(null);
    setPreview(null);
    if (!picked) return;
    const { file, error } = AVATAR_TYPES.includes(picked.type) ? await prepareUpload(picked) : { error: "Format harus JPG, PNG, atau WEBP." };
    if (input.files?.[0] !== picked) return;
    if (!file) {
      setLocalError(error);
      input.value = "";
      return;
    }
    setInputFile(input, file);
    setPreview(URL.createObjectURL(file));
  }

  function cancel() {
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const shown = preview ?? avatarUrl;
  return (
    <Card className="p-4 sm:p-5">
      <ToastFeedback error={state?.error} success={state?.message} />
      <form action={action} className="flex items-center gap-4">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar Buyer bisa dari S3/CDN eksternal
          <img src={shown} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-sand-200" />
        ) : (
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-extrabold text-brand-700">{initials(name)}</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words text-lg font-extrabold leading-6 text-sand-900">{name}</p>
          {email && <p className="break-all text-sm text-sand-500">{email}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {/* Input asli disembunyikan supaya teksnya tidak mengikuti bahasa browser. */}
            <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-white px-4 text-sm font-bold text-sand-700 ring-1 ring-inset ring-sand-300 focus-within:ring-2 focus-within:ring-brand-500 hover:bg-sand-50">
              {preview ? "Pilih foto lain" : avatarUrl ? "Ganti foto" : "Tambah foto"}
              <input ref={inputRef} type="file" name="file" accept={AVATAR_TYPES.join(",")} onChange={(e) => void handleFile(e.target)} className="sr-only" />
            </label>
            {preview && (
              <>
                <Button type="submit" loading={pending} className="min-h-10">Simpan foto</Button>
                <Button type="button" variant="ghost" onClick={cancel} disabled={pending}>Batal</Button>
              </>
            )}
          </div>
          {localError && <p role="alert" className="mt-2 text-sm text-rose-700">{localError}</p>}
        </div>
      </form>
    </Card>
  );
}

export function ProfileForms({ profile, callbackUrl }: { profile: Profile; callbackUrl?: string }) {
  const [profileState, profileAction, profilePending] = useActionState(updateBuyerProfileAction, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState(changeBuyerPasswordAction, undefined);
  const [showPasswords, setShowPasswords] = useState(false);
  return (
    <>
      <Card>
        <CardHeader title="Data diri" subtitle="Dipakai Seller untuk mengabari pesanan Anda." />
        <form action={profileAction} className="space-y-4 px-4 py-4 sm:px-5">
          <ToastFeedback error={profileState?.error} success={profileState?.message} />
          {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap" required><Input name="name" defaultValue={profile.name} required autoComplete="name" /></Field>
            <Field label="Nomor WhatsApp" required><Input name="phone" defaultValue={profile.phone ?? ""} required inputMode="tel" autoComplete="tel" placeholder="081234567890" /></Field>
          </div>
          <Button type="submit" loading={profilePending} className="min-h-10">{callbackUrl ? "Simpan dan lanjut checkout" : "Simpan"}</Button>
        </form>
      </Card>
      {profile.hasPassword ? (
        <Card>
          <CardHeader title="Kata sandi" action={!showPasswords && <Button type="button" variant="secondary" onClick={() => setShowPasswords(true)}>Ganti</Button>} />
          {showPasswords ? (
            <form action={passwordAction} className="space-y-4 px-4 py-4 sm:px-5">
              <ToastFeedback error={passwordState?.error} success={passwordState?.message} />
              <Field label="Kata sandi sekarang" required><PasswordInput name="currentPassword" autoComplete="current-password" required /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kata sandi baru" required hint="Minimal 8 karakter."><PasswordInput name="newPassword" autoComplete="new-password" required minLength={8} /></Field>
                <Field label="Ulangi kata sandi baru" required><PasswordInput name="confirmPassword" autoComplete="new-password" required minLength={8} /></Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={passwordPending}>Simpan kata sandi</Button>
                <Button type="button" variant="ghost" onClick={() => setShowPasswords(false)}>Batal</Button>
              </div>
            </form>
          ) : (
            <p className="px-4 py-4 text-sm text-sand-500 sm:px-5">Dipakai bersama email untuk masuk.</p>
          )}
        </Card>
      ) : (
        <Card>
          <CardHeader title="Kata sandi" action={<LinkButton href={`/account/forgot-password?email=${encodeURIComponent(profile.email ?? "")}`} variant="secondary">Buat</LinkButton>} />
          <p className="px-4 py-4 text-sm leading-6 text-sand-500 sm:px-5">Anda masuk dengan Google. Buat kata sandi jika ingin bisa masuk dengan email juga.</p>
        </Card>
      )}
    </>
  );
}
