"use client";

import { useState, useTransition } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { useRouter } from "next/navigation";
import { rollbackImportAction } from "../actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { ToastFeedback, useToast } from "@/components/Toast";

export function RollbackButton({ importLogId }: { importLogId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useOverlayWhilePending(pending);
  const [error, setError] = useState<string>();
  const { confirm } = useConfirm();
  const toast = useToast();

  async function run() {
    const ok = await confirm({
      title: "Batalkan impor ini?",
      description: "Semua data yang masuk dari impor ini akan dihapus.",
      confirmLabel: "Batalkan impor",
    });
    if (!ok) return;
    setError(undefined);
    startTransition(async () => {
      const res = await rollbackImportAction(importLogId);
      if (res?.error) setError(res.error);
      else {
        toast.success("Impor dibatalkan.");
        router.refresh();
      }
    });
  }

  return (
    <div className="text-right">
      <button
        onClick={run}
        disabled={pending}
        className="min-h-9 rounded-full px-3 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
      >
        {pending ? "Memproses…" : "Batalkan impor"}
      </button>
      <ToastFeedback error={error} />
    </div>
  );
}
