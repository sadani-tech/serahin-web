"use client";

import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/Toast";
import { setAcceptsResellers } from "./actions";

export function AcceptResellersToggle({ accepts }: { accepts: boolean }) {
  const [shown, setShown] = useOptimistic(accepts);
  const [busy, startTransition] = useTransition();
  const toast = useToast();

  function change(next: boolean) {
    startTransition(async () => {
      setShown(next);
      const { error } = await setAcceptsResellers(next);
      if (error) toast.error(error);
      else toast.success(next ? "Pembeli bisa mengajukan jadi reseller." : "Pengajuan reseller ditutup.");
    });
  }

  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-200 bg-white px-4 py-3.5 shadow-sm sm:px-5">
      <input type="checkbox" checked={shown} disabled={busy} onChange={(event) => change(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
      <span className="text-sm"><b className="text-sand-900">Terima pengajuan dari pembeli</b><span className="block leading-6 text-sand-500">Menampilkan tombol Ajukan jadi reseller di halaman toko Anda.</span></span>
    </label>
  );
}
