"use client";

import { useState } from "react";
import { verifyPayment, deletePayment, syncGatewayPaymentAsSeller, verifyGatewayPaymentManually, expireGatewayPaymentAsSeller } from "../actions";
import { useConfirm } from "@/components/ConfirmDialog";
import { useApiTransition } from "@/hooks/useNavLoading";
import { GATEWAY_STATUS } from "@/lib/domain";
import type { PaymentVerification } from "@/lib/types";

export function PaymentActions({
  paymentId,
  status,
  gateway,
}: {
  paymentId: string;
  status: PaymentVerification;
  /** Diisi untuk pembayaran gateway: diverifikasi lewat sinkronisasi provider, bukan manual. */
  gateway?: { orderId: string; canSync: boolean; gatewayStatus?: string | null };
}) {
  const { confirm, prompt } = useConfirm();
  const { pending, run } = useApiTransition();
  const [message, setMessage] = useState<string>();
  const decide = (action: () => Promise<{ error?: string }>) => run(async () => setMessage((await action()).error));

  if (gateway) {
    const awaiting = status === "MENUNGGU_VERIFIKASI";
    // Dibayar setelah tagihan ditutup: belum dihitung, Seller memutuskan.
    const paidAfterClose = status === "KEDALUWARSA" && gateway.gatewayStatus === "PAID";
    if (!gateway.canSync || (!awaiting && !paidAfterClose)) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        {paidAfterClose && (
          <p className="w-full text-xs font-semibold text-rose-700">
            Dana masuk setelah tagihan ditutup. Verifikasi bila dipakai untuk tagihan ini, atau refund ke Buyer.
          </p>
        )}
        {awaiting && <button
          disabled={pending}
          onClick={() =>
            run(async () => {
              const res = await syncGatewayPaymentAsSeller(gateway.orderId, paymentId);
              setMessage(
                res.error ??
                  (res.gatewayStatus === "PENDING"
                    ? "Pembayaran ini belum diterima penyedia QRIS."
                    : `Status dari penyedia: ${GATEWAY_STATUS[res.gatewayStatus ?? ""] ?? res.gatewayStatus ?? "-"}`),
              );
            })
          }
          className="min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 bg-brand-600 text-white hover:bg-brand-700"
        >
          Cek status otomatis
        </button>}
        <button
          disabled={pending}
          onClick={async () => {
            const ok = await confirm({
              title: "Verifikasi manual pembayaran otomatis ini?",
              description:
                "Lakukan hanya bila dana sudah dipastikan masuk di dashboard GDC. Pembayaran akan ditandai lunas dan tidak disinkronkan ulang.",
              confirmLabel: "Verifikasi",
            });
            if (!ok) return;
            run(async () => {
              const res = await verifyGatewayPaymentManually(gateway.orderId, paymentId);
              if (res.error) setMessage(res.error);
            });
          }}
          className="min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 border border-brand-300 text-brand-700 hover:bg-brand-50"
        >
          Verifikasi manual
        </button>
        {awaiting && (
          <button
            disabled={pending}
            onClick={async () => {
              const ok = await confirm({
                title: "Tandai tagihan ini kedaluwarsa?",
                description:
                  "Lakukan bila di dashboard GDC tagihan ini sudah Expired. Status penyedia dicek dulu; setelah ditandai, Buyer dapat membayar lewat transfer manual.",
                confirmLabel: "Tandai kedaluwarsa",
              });
              if (!ok) return;
              run(async () => {
                const res = await expireGatewayPaymentAsSeller(gateway.orderId, paymentId);
                if (res.error) setMessage(res.error);
              });
            }}
            className="min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 border border-sand-300 text-sand-700 hover:bg-sand-50"
          >
            Tandai kedaluwarsa
          </button>
        )}
        {message && <p className="w-full text-xs font-semibold text-accent-700">{message}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "TERVERIFIKASI" && (
        <button
          disabled={pending}
          onClick={() => decide(() => verifyPayment(paymentId, "TERVERIFIKASI"))}
          className="min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 bg-brand-600 text-white hover:bg-brand-700"
        >
          Verifikasi
        </button>
      )}
      {status !== "DITOLAK" && (
        <button
          disabled={pending}
          onClick={async () => {
            const alasan = await prompt({
              title: status === "TERVERIFIKASI" ? "Batalkan verifikasi pembayaran?" : "Tolak pembayaran?",
              description: "Pembayaran ini menjadi Ditolak dan tidak mengurangi tagihan. Buyer melihat alasannya.",
              label: "Alasan",
            });
            if (!alasan) return;
            decide(() => verifyPayment(paymentId, "DITOLAK", undefined, alasan));
          }}
          className={`min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 text-rose-700 ${status === "TERVERIFIKASI" ? "hover:bg-rose-50" : "border border-rose-200 hover:bg-rose-50"}`}
        >
          {status === "TERVERIFIKASI" ? "Batalkan verifikasi" : "Tolak"}
        </button>
      )}
      <button
        disabled={pending}
        onClick={async () => {
          const ok = await confirm({
            title: "Hapus catatan pembayaran ini?",
            description: "Catatan pembayaran akan dihapus permanen.",
            confirmLabel: "Hapus",
          });
          if (ok) decide(() => deletePayment(paymentId));
        }}
        className="min-h-9 rounded-full px-3.5 text-xs font-bold disabled:opacity-50 text-sand-500 hover:bg-sand-100"
      >
        Hapus
      </button>
      {message && <p role="alert" className="w-full text-xs font-semibold text-rose-700">{message}</p>}
    </div>
  );
}
