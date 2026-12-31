"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function PaymentStatusRefresh({ pending }: { pending: boolean }) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const refreshInProgress = useRef(false);

  const refresh = useCallback(() => {
    if (refreshInProgress.current) return;
    refreshInProgress.current = true;
    startTransition(() => router.refresh());
  }, [router]);

  useEffect(() => {
    if (!isRefreshing) {
      if (refreshInProgress.current) {
        refreshInProgress.current = false;
        setLastChecked(new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }));
      }
      return;
    }
    refreshInProgress.current = true;
  }, [isRefreshing]);

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 15_000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [pending, refresh]);

  return (
    <div className="flex flex-col gap-3 border-t border-sand-100 px-4 py-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-sm leading-6 text-sand-500" aria-live="polite">
        {isRefreshing
          ? "Memeriksa pembayaran…"
          : lastChecked
            ? `Terakhir diperiksa pukul ${lastChecked}.`
            : pending
              ? "Sudah bayar? Halaman ini berubah sendiri setelah pembayaran masuk."
              : "Tekan tombol ini setelah membayar."}
      </p>
      <Button type="button" variant="secondary" onClick={refresh} loading={isRefreshing} className="min-h-10 shrink-0">Perbarui status</Button>
    </div>
  );
}
