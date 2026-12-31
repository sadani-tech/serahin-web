"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { leaveReseller } from "@/app/account/reseller-actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";

/** Buyer membatalkan pengajuan yang belum dijawab, atau berhenti menjadi reseller. */
export function LeaveResellerButton({ id, storeSlug, storeName, pending }: { id: string; storeSlug: string; storeName: string; pending: boolean }) {
  const [busy, startTransition] = useTransition();
  const { confirm } = useConfirm();
  const toast = useToast();
  const router = useRouter();

  async function leave() {
    const ok = await confirm(pending
      ? { title: "Batalkan pengajuan reseller?", description: `${storeName} tidak akan melihat pengajuan ini lagi. Anda bisa mengajukan lagi kapan saja.`, confirmLabel: "Ya, batalkan", cancelLabel: "Kembali" }
      : { title: `Berhenti menjadi reseller ${storeName}?`, description: "Pesanan baru memakai harga normal. Pesanan yang sudah dibuat tidak berubah.", confirmLabel: "Ya, berhenti", cancelLabel: "Kembali" });
    if (!ok) return;
    startTransition(async () => {
      const { error } = await leaveReseller(id, storeSlug);
      if (error) toast.error(error);
      else toast.success(pending ? "Pengajuan dibatalkan." : `Anda bukan lagi reseller ${storeName}.`);
      router.refresh();
    });
  }

  return <Button type="button" variant="ghost" disabled={busy} onClick={() => void leave()} className="min-h-10">{busy ? "Memproses…" : pending ? "Batalkan" : "Berhenti"}</Button>;
}
