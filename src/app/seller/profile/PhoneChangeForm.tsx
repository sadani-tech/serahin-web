"use client";

import { useActionState, useState } from "react";
import { Notice } from "@/components/page";
import { ToastFeedback } from "@/components/Toast";
import { Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { requestPhoneChange } from "./actions";

type PhoneRequest = { id: string; newPhone: string; status: string; decisionReason: string | null; createdAt: string };

export function PhoneChangeForm({ currentPhone, requests }: { currentPhone: string | null; requests: PhoneRequest[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(requestPhoneChange, undefined);
  const waiting = requests.find((item) => item.status === "PENDING");
  const history = requests.filter((item) => item.status !== "PENDING");
  return (
    <Card>
      <CardHeader title="Nomor WhatsApp toko" subtitle="Nomor baru berlaku setelah disetujui Admin." />
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="break-all text-lg font-extrabold text-sand-900">{currentPhone || "Belum ada nomor"}</p>
          {!waiting && <Button type="button" variant="secondary" onClick={() => setOpen(true)}>Ajukan ganti nomor</Button>}
        </div>
        {waiting && <Notice tone="warn">Permintaan mengganti ke <strong>{waiting.newPhone}</strong> sedang diperiksa Admin.</Notice>}
        {history.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-bold text-brand-700">Riwayat permintaan</summary>
            <ul className="mt-2 divide-y divide-sand-100">
              {history.map((item) => (
                <li key={item.id} className="py-2.5"><strong>{item.newPhone}</strong> · {item.status === "APPROVED" ? "Disetujui" : "Ditolak"}{item.decisionReason && <p className="mt-0.5 text-sand-600">Alasan: {item.decisionReason}</p>}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {open && !waiting && (
        <WorkspaceDialog title="Ajukan ganti nomor" onClose={() => setOpen(false)}>
          <form action={action} className="space-y-4">
            <Field label="Nomor baru" required hint={`Nomor sekarang: ${currentPhone || "belum ada"}`}><Input name="newPhone" required inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" /></Field>
            <Field label="Alasan perubahan" required hint="Minimal 10 karakter."><Textarea name="reason" required minLength={10} maxLength={1000} rows={3} /></Field>
            <ToastFeedback error={state?.error} success={state?.success} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
              <Button loading={pending}>{pending ? "Mengirim…" : "Kirim permintaan"}</Button>
            </div>
          </form>
        </WorkspaceDialog>
      )}
    </Card>
  );
}
