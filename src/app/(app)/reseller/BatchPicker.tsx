"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Select } from "@/components/ui";
import { CAMPAIGN_STATUS_LABEL } from "@/lib/domain";
import type { ResellerPriceEvent } from "@/lib/reseller";
import type { CampaignStatus } from "@/lib/types";

export function BatchPicker({ events, selectedId }: { events: ResellerPriceEvent[]; selectedId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-5" aria-busy={pending}>
      <Field label="Batch PO" hint="Harga reseller diisi per Batch PO dan bisa diubah kapan saja. Pesanan yang sudah dibuat tidak berubah.">
        <Select value={selectedId} disabled={pending} onChange={(event) => startTransition(() => router.push(`/reseller?tab=harga&po=${encodeURIComponent(event.target.value)}`, { scroll: false }))}>
          {events.map((event) => (
            <option key={event.id} value={event.id}>{event.title} · {CAMPAIGN_STATUS_LABEL[event.status as CampaignStatus] ?? event.status} · {event.pricedCount} dari {event.productCount} produk terisi</option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
