"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmDialog";
import { Pill } from "@/components/page";
import { Button, Card, CardHeader } from "@/components/ui";
import { decideSellerPhoneChange } from "../management-actions";

export type PhoneChangeRequest = { id: string; oldPhone: string | null; newPhone: string; reason: string; createdAt: string; seller: { businessName: string; contactPhone: string | null } };

export function PhoneChangeRequests({ requests }: { requests: PhoneChangeRequest[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { confirm, prompt } = useConfirm();
  const router = useRouter();
  async function decide(request: PhoneChangeRequest, decision: "approve" | "reject") {
    const reason = decision === "reject" ? await prompt({ title: `Tolak permintaan ${request.seller.businessName}`, description: <div className="space-y-2 text-left text-sm"><p>{request.oldPhone || "Belum tercatat"} → <b>{request.newPhone}</b></p><p className="rounded-xl bg-sand-50 p-3">Alasan Seller: {request.reason}</p></div>, label: "Alasan penolakan untuk Seller", confirmLabel: "Tolak", variant: "danger" }) : undefined;
    if (decision === "reject" && !reason) return;
    if (decision === "approve" && !await confirm({ title: `Setujui nomor baru ${request.seller.businessName}?`, description: <div className="space-y-2 text-left text-sm"><p>{request.oldPhone || "Belum tercatat"} → <b>{request.newPhone}</b></p><p className="rounded-xl bg-sand-50 p-3">Alasan Seller: {request.reason}</p><p>Kontak toko langsung berubah setelah disetujui.</p></div>, confirmLabel: "Setujui", variant: "primary" })) return;
    setBusy(request.id); setError("");
    const result = await decideSellerPhoneChange(request.id, decision, reason ?? undefined);
    setBusy(null);
    if (result.error) setError(result.error); else router.refresh();
  }
  if (requests.length === 0) return null;
  return (
    <Card>
      <CardHeader title="Permintaan ganti nomor" subtitle="Periksa alasannya sebelum kontak toko diubah." action={<Pill tone="warn">{requests.length} menunggu</Pill>} />
      {error && <p role="alert" className="px-5 pt-4 text-sm font-semibold text-rose-700">{error}</p>}
      <ul className="divide-y divide-sand-100">
        {requests.map((request) => (
          <li key={request.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0 text-sm">
              <h3 className="font-extrabold text-sand-900">{request.seller.businessName}</h3>
              <p className="mt-0.5 break-all text-sand-700">{request.oldPhone || "Belum ada nomor"} → <strong className="text-brand-700">{request.newPhone}</strong></p>
              <p className="mt-0.5 text-sand-500">Alasan: {request.reason}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button type="button" variant="secondary" disabled={busy === request.id} onClick={() => decide(request, "reject")} className="flex-1">Tolak</Button>
              <Button type="button" loading={busy === request.id} onClick={() => decide(request, "approve")} className="flex-1">Setujui</Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
