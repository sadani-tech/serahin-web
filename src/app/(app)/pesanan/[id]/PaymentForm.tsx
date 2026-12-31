"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { Button, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { PAYMENT_TYPE_LABEL, METODE_PENGIRIMAN_LABEL } from "@/lib/domain";
import { PaymentScheme, MetodePengiriman } from "@/lib/types";
import { FileUploadField } from "@/components/FileUploadField";
import { withUploadGuard } from "@/lib/upload";
import { addPayment, type PaymentFormState } from "../actions";

export function PaymentForm({
  orderId,
  scheme,
  sisaDp,
  sisaTotal,
}: {
  orderId: string;
  scheme: PaymentScheme;
  sisaDp: number;
  sisaTotal: number;
}) {
  const action = withUploadGuard(addPayment.bind(null, orderId));
  const [state, formAction, pending] = useActionState<
    PaymentFormState,
    FormData
  >(action, undefined);
  useOverlayWhilePending(pending);
  const formRef = useRef<HTMLFormElement>(null);
  const defaultJenis = scheme === "LUNAS" ? "LUNAS" : "DP";
  const [jenis, setJenis] = useState<string>(defaultJenis);
  const [metode, setMetode] = useState<MetodePengiriman | "">("");
  const [alamat, setAlamat] = useState("");

  // Reset form setelah sukses (state kembali undefined tanpa error).
  useEffect(() => {
    if (state === undefined) {
      const timer = window.setTimeout(() => {
        formRef.current?.reset();
        setJenis(defaultJenis);
        setMetode("");
        setAlamat("");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [state, defaultJenis]);

  const jenisOptions =
    scheme === "LUNAS"
      ? (["LUNAS"] as const)
      : (["DP", "PELUNASAN"] as const);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state?.error && <FormError message={state.error} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Jenis" required>
          <Select
            name="jenis"
            required
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
          >
            {jenisOptions.map((j) => (
              <option key={j} value={j}>
                {PAYMENT_TYPE_LABEL[j]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Jumlah (Rp)"
          required
          hint={
            scheme === "DP_PELUNASAN"
              ? `Saran DP: Rp${sisaDp.toLocaleString("id-ID")} · Sisa total: Rp${sisaTotal.toLocaleString("id-ID")}`
              : `Sisa total: Rp${sisaTotal.toLocaleString("id-ID")}`
          }
        >
          <CurrencyInput name="jumlah" required placeholder="0" />
        </Field>
        <Field label="Tanggal bayar">
          <Input name="tanggal" type="date" />
        </Field>
        <FileUploadField name="bukti" label="Bukti transfer" required />
      </div>

      {jenis === "PELUNASAN" && (
        <div className="space-y-3 rounded-lg bg-sand-50 p-3 ring-1 ring-inset ring-sand-200">
          <Field
            label="Metode pengiriman"
            required
           
          >
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(METODE_PENGIRIMAN_LABEL) as MetodePengiriman[]).map(
                (opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                      metode === opt
                        ? "border-brand-500 bg-white ring-1 ring-brand-500"
                        : "border-sand-200 bg-white hover:border-sand-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="metodePengiriman"
                      value={opt}
                      checked={metode === opt}
                      onChange={() => setMetode(opt)}
                      required
                      className="h-4 w-4 accent-brand-600"
                    />
                    <span className="font-medium text-sand-800">
                      {METODE_PENGIRIMAN_LABEL[opt]}
                    </span>
                  </label>
                ),
              )}
            </div>
          </Field>

          {metode === "EKSPEDISI" && (
            <Field
              label="Alamat pengiriman lengkap"
              required
              hint="Nama, Nomor HP, dan alamat lengkap untuk pengiriman ekspedisi."
            >
              <Textarea
                name="alamatPengiriman"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                rows={3}
                required
                placeholder="Nama · No HP · Alamat lengkap (jalan, kecamatan, kota, kode pos)"
              />
            </Field>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Catat pembayaran"}
        </Button>
      </div>
    </form>
  );
}
