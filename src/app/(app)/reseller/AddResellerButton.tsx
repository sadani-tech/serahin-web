"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { Button, Field, FormError, Input } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { appointReseller } from "./actions";
import { useNavLoading } from "@/hooks/useNavLoading";

export function AddResellerButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>+ Tambah reseller</Button>
      {open && <AddDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const { navigate } = useNavLoading();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await appointReseller({ email: email.trim() });
      if (result.error) return setError(result.error);
      toast.success(`${email.trim()} sekarang reseller toko Anda.`);
      onClose();
      navigate("/reseller");
      router.refresh();
    });
  }

  return (
    <WorkspaceDialog title="Tambah reseller" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <FormError message={error} />}
        <Field label="Email akun pembeli" required hint="Pembeli harus sudah punya akun Buyer di Serahin.">
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="nama@email.com" />
        </Field>
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm leading-6 text-sand-600">Pembeli langsung menjadi reseller dan mendapat pemberitahuan lewat email. Anda bisa mengakhirinya kapan saja.</p>
        <div className="flex gap-2 sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} className="min-h-11 flex-1 sm:flex-none">Batal</Button>
          <Button type="submit" loading={busy} className="min-h-11 flex-1 sm:flex-none">Jadikan reseller</Button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
