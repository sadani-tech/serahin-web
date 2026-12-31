"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { LinkButton } from "@/components/ui";
import { PageIcon, Pill } from "@/components/page";
import { buyerProgress, buyerStep } from "@/lib/buyer-order";
import { ORDER_PROGRESS_LABEL, orderProgressTone } from "@/lib/domain";
import { formatRupiah, formatTanggal } from "@/lib/format";
import type { OrderProgressStatus } from "@/lib/types";
import { loadBuyerOrders } from "./orders-actions";
import type { Dashboard } from "./page";

type Order = Dashboard["orders"][number];

export function MoreBuyerOrders({ status, initialPage, totalPages, initialCount, total }: { status: string; initialPage: number; totalPages: number; initialCount: number; total: number }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(initialPage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const load = useCallback(async () => {
    if (busyRef.current || page >= totalPages) return;
    busyRef.current = true; setBusy(true); setError("");
    try {
      const next = await loadBuyerOrders(page + 1, status);
      setOrders((current) => [...current, ...next.orders]);
      setPage(next.pagination.page);
    } catch { setError("Pesanan berikutnya belum berhasil dimuat. Coba lagi."); }
    finally { busyRef.current = false; setBusy(false); }
  }, [page, status, totalPages]);
  useEffect(() => {
    if (error || page >= totalPages || !trigger.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void load(); }, { rootMargin: "200px" });
    observer.observe(trigger.current);
    return () => observer.disconnect();
  }, [error, page, totalPages, load]);
  return <div className="space-y-3" aria-live="polite">
    {orders.length > 0 && <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>}
    {page < totalPages && <div ref={trigger} className="flex flex-col items-center gap-2 py-4"><p className="text-xs text-sand-500">Menampilkan {initialCount + orders.length} dari {total} pesanan</p><button type="button" disabled={busy} onClick={() => void load()} className="min-h-11 rounded-full border border-sand-300 bg-white px-6 text-sm font-bold text-sand-800 hover:bg-sand-50 disabled:opacity-60">{busy ? "Memuat…" : "Tampilkan lebih banyak"}</button>{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}</div>}
    {page >= totalPages && total > initialCount && <p className="py-4 text-center text-xs text-sand-500">Semua {total} pesanan sudah ditampilkan.</p>}
  </div>;
}

export function OrderCard({ order }: { order: Order }) {
  const step = buyerStep(order);
  const progress = buyerProgress(order);
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const first = order.items[0];
  const thumb = first?.salesEventItem?.displayImages[0] ?? first?.salesEventItem?.productVariant.images[0] ?? null;
  const more = order.items.length - 1;
  const href = `/account/orders/${order.id}`;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm transition hover:border-brand-300">
      <Link href={href} className="flex flex-1 gap-3.5 p-4 sm:gap-4 sm:p-5">
        {thumb ? <Image unoptimized src={thumb} alt="" width={72} height={72} className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl bg-sand-100 object-cover" /> : <span className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-400"><PageIcon name="bag" /></span>}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <span className="min-w-0 break-words font-extrabold leading-6 text-sand-900">{order.salesEvent.title}</span>
            <Pill tone={orderProgressTone(progress)}>{ORDER_PROGRESS_LABEL[progress as OrderProgressStatus] ?? progress}</Pill>
          </span>
          {first?.variantNameSnapshot && <span className="mt-0.5 block text-sm text-sand-600">{first.variantNameSnapshot}{more > 0 && ` dan ${more} produk lain`}</span>}
          <span className="mt-0.5 block text-xs text-sand-500">{units} barang · dipesan {formatTanggal(order.createdAt)}</span>
        </span>
      </Link>
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-t border-sand-100 px-4 py-3 sm:px-5">
        {step.kind === "pay" ? (
          <>
            <p className="min-w-0"><span className="block text-xs text-sand-500">{step.amountLabel}</span><strong className="tabular-nums text-sand-900">{formatRupiah(step.amount)}</strong></p>
            <LinkButton href={`/portal/${order.publicToken}#bayar`} className="min-h-10">{step.cta}</LinkButton>
            {step.tone === "danger" && <p className="w-full text-sm text-rose-700">{step.title}. {step.description}</p>}
          </>
        ) : (
          <>
            <p className="min-w-0"><span className="block text-xs text-sand-500">Total pesanan</span><strong className="tabular-nums text-sand-900">{formatRupiah(order.billing.total)}</strong></p>
            {step.kind === "track"
              ? <LinkButton href={`${href}#pengiriman`} variant="secondary" className="min-h-10">{step.cta}</LinkButton>
              : step.kind === "wait"
                ? <span className="flex items-center gap-1.5 text-sm font-bold text-sand-600"><PageIcon name="clock" className="h-4 w-4 shrink-0" />{order.nextAction === "WAIT_VERIFICATION" ? "Pembayaran diperiksa" : "Alamat belum ada"}</span>
                : order.paymentStatus === "PAID" && <span className="flex items-center gap-1.5 text-sm font-bold text-brand-700"><PageIcon name="check" className="h-4 w-4 shrink-0" />Lunas</span>}
          </>
        )}
      </div>
    </article>
  );
}
