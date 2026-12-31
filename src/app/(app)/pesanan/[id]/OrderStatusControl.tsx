"use client";

import { useState } from "react";
import { Select } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { ORDER_PROGRESS_LABEL, ORDER_PROGRESS_OPTIONS } from "@/lib/domain";
import { OrderProgressStatus } from "@/lib/types";
import { changeOrderProgress } from "../actions";

export function OrderStatusControl({
  orderId,
  current,
  isCustom,
}: {
  orderId: string;
  current: OrderProgressStatus;
  isCustom: boolean;
}) {
  const [target, setTarget] = useState<OrderProgressStatus | "INHERIT">(isCustom ? current : "INHERIT");
  const changed = target !== (isCustom ? current : "INHERIT");
  const action = changeOrderProgress.bind(null, orderId);

  return (
    <form action={action} className="space-y-3">
      <div>
        <h2 className="text-base font-extrabold text-sand-900">Status pesanan</h2>
        <p className="mb-3 mt-0.5 text-sm text-sand-500">Biasanya mengikuti tahap Batch PO. Ubah hanya jika pesanan ini berbeda.</p>
        <Select
          name="progressStatus"
          aria-label="Status pesanan"
          value={target}
          onChange={(e) => setTarget(e.target.value as OrderProgressStatus | "INHERIT")}
        >
          <option value="INHERIT">Ikuti tahap Batch PO</option>
          {ORDER_PROGRESS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {ORDER_PROGRESS_LABEL[s]}
            </option>
          ))}
        </Select>
      </div>
      {changed && <SubmitButton loadingText="Menyimpan…" className="w-full">Simpan status</SubmitButton>}
    </form>
  );
}
