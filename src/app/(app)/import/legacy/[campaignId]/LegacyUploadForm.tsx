"use client";

import { useActionState } from "react";
import { useOverlayWhilePending } from "@/hooks/useNavLoading";
import { Button, Field, FormError, Input, Select } from "@/components/ui";
import { CurrencyInput } from "@/components/CurrencyInput";
import { ORDER_STATUS_LABEL, ORDER_STATUS_ORDER } from "@/lib/domain";
import { uploadLegacy } from "../../legacy-actions";
import { type ImportUploadState } from "../../constants";

export function LegacyUploadForm({ campaignId }: { campaignId: string }) {
  const action = uploadLegacy.bind(null, campaignId);
  const [state, formAction, pending] = useActionState<
    ImportUploadState,
    FormData
  >(action, undefined);
  useOverlayWhilePending(pending);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && <FormError message={state.error} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="DP per pesanan (Rp)"
          required
          hint="Google Form tidak menyimpan nominal, jadi angka ini dipakai untuk semua baris."
        >
          <CurrencyInput name="dpNominal" defaultValue={100000} required />
        </Field>
        <Field label="Status pesanan" required>
          <Select name="defaultStatus" defaultValue="DP_DITERIMA" required>
            {ORDER_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Status verifikasi pembayaran"
          hint="Pilih Terverifikasi jika uangnya memang sudah diterima."
        >
          <Select name="verifikasi" defaultValue="TERVERIFIKASI">
            <option value="TERVERIFIKASI">Terverifikasi</option>
            <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
          </Select>
        </Field>
      </div>

      <Field
        label="File dari Google Form"
        required
        hint="Excel atau CSV dengan 4 kolom: Timestamp, Nama - Nomor Whatsapp, Pesanan - Qty, Bukti DP."
      >
        <Input
          name="file"
          type="file"
          accept=".xlsx,.xls,.csv"
          required
        />
      </Field>

      <Button type="submit" disabled={pending}>
        {pending ? "Memproses…" : "Unggah dan periksa"}
      </Button>
    </form>
  );
}
