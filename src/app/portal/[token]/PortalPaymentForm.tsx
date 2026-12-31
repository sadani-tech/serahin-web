"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button, FormError } from "@/components/ui";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { ToastFeedback } from "@/components/Toast";
import type { TransferAccount } from "@/components/TransferAccountList";
import { GatewayMethodSelect } from "@/components/GatewayMethodSelect";
import { formatRupiah } from "@/lib/format";
import { startPortalGatewayPayment, submitPortalPayment, type PortalPaymentState } from "../actions";
import { ChannelOptions, TransferBox, transferAccounts, type LegacyTransfer, type PortalChannel } from "./PaymentChannelFields";

/**
 * Pembayaran DP atau bayar penuh. Pelunasan per produk (termasuk pilihan
 * pengiriman) ada di PortalSettlementForm.
 */
export function PortalPaymentForm({
  token,
  amountDue,
  amountLabel,
  initialPaymentChannel,
  lockInitialChannel = false,
  gatewayAvailable = false,
  manualTransfer,
  manualTransfers,
  resumePayment = false,
}: {
  token: string;
  amountDue: number;
  amountLabel: string;
  initialPaymentChannel?: PortalChannel;
  lockInitialChannel?: boolean;
  gatewayAvailable?: boolean;
  manualTransfer?: LegacyTransfer;
  manualTransfers?: TransferAccount[];
  resumePayment?: boolean;
}) {
  const [state, formAction, manualPending] = useActionState<PortalPaymentState, FormData>(withUploadGuard(submitPortalPayment.bind(null, token)), undefined);
  const [gwState, gwFormAction, gwPending] = useActionState<PortalPaymentState, FormData>(withUploadGuard(startPortalGatewayPayment.bind(null, token)), undefined);
  const pending = manualPending || gwPending;
  const [channel, setChannel] = useState<PortalChannel>(initialPaymentChannel !== "MANUAL_TRANSFER" && gatewayAvailable ? "GATEWAY" : "MANUAL_TRANSFER");
  const gateway = channel === "GATEWAY";
  const accounts = transferAccounts(manualTransfers, manualTransfer);
  const manualReady = accounts.length > 0;
  const paymentAttemptKey = useRef<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("paymentChannel", channel);
    fd.set("jumlahBayar", String(amountDue));
    if (gateway) {
      paymentAttemptKey.current ??= crypto.randomUUID();
      fd.set("idempotencyKey", paymentAttemptKey.current);
    }
    startTransition(() => (gateway ? gwFormAction(fd) : formAction(fd)));
  }

  const errorMessage = state?.error ?? gwState?.error;

  useEffect(() => {
    if (!resumePayment && !errorMessage) return;
    const timer = window.setTimeout(() => {
      document.getElementById("portal-payment-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, resumePayment ? 150 : 0);
    return () => window.clearTimeout(timer);
  }, [errorMessage, resumePayment]);

  if (state?.ok) {
    return (
      <p className="text-sm leading-6 text-brand-800">
        <ToastFeedback success="Bukti pembayaran terkirim." />
        Bukti pembayaran terkirim. Statusnya berubah setelah Seller memeriksanya.
      </p>
    );
  }

  return (
    <form id="portal-payment-form" onSubmit={handleSubmit} className="scroll-mt-24 space-y-5">
      {errorMessage && <FormError message={errorMessage} />}
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-sand-600">{amountLabel}</p>
        <p className="text-2xl font-extrabold tracking-tight tabular-nums text-sand-900">{formatRupiah(amountDue)}</p>
      </div>

      {!lockInitialChannel && <ChannelOptions channel={channel} onChange={setChannel} gatewayAvailable={gatewayAvailable} accounts={accounts} />}
      {gwState?.error && manualReady && <p className="text-sm text-sand-600">QRIS gagal dibuat? Perbarui halaman ini dulu. Transfer manual bisa dipakai setelah tagihan QRIS dipastikan gagal atau kedaluwarsa.</p>}
      <GatewayMethodSelect amount={amountDue} enabled={gateway && gatewayAvailable} />

      {!gateway && manualReady && (
        <>
          <TransferBox accounts={accounts} amount={amountDue} />
          <FileUploadField name="bukti" label="Bukti transfer" required />
        </>
      )}
      {!gateway && !manualReady && lockInitialChannel && <p className="text-sm font-bold text-rose-700">Rekening Seller belum tersedia. Hubungi Seller sebelum transfer.</p>}

      <Button type="submit" loading={pending} className="min-h-12 w-full text-base" disabled={gateway ? !gatewayAvailable : !manualReady}>
        {gateway ? `Bayar ${formatRupiah(amountDue)}` : "Kirim bukti transfer"}
      </Button>
    </form>
  );
}
