import { ORDER_PROGRESS_LABEL } from "@/lib/domain";
import type { OrderProgressStatus } from "@/lib/types";

const STEPS = ["PO dibuka", "PO ditutup", "Produksi", "Siap kirim", "Dikirim", "Selesai"];

const STEP_OF: Record<string, number> = {
  OPEN: 0, CLOSED: 1,
  PRODUCTION: 2, SUPPLIER_PROCESSING: 2, INTERNATIONAL_TRANSIT: 2, ARRIVED_INDONESIA: 2, QUALITY_CHECK: 2,
  PACKING: 3, READY_TO_SHIP: 3,
  SHIPMENT: 4, SHIPPED: 4,
  DELIVERED: 5, COMPLETED: 5,
};

/** Posisi pesanan dari PO dibuka sampai selesai. Tidak tampil untuk pesanan yang batal. */
export function OrderProgress({ status }: { status: string }) {
  const current = STEP_OF[status];
  if (current === undefined) return null;
  return (
    <div>
      <p className="text-sm font-bold text-sand-900">
        {ORDER_PROGRESS_LABEL[status as OrderProgressStatus]}
        <span className="ml-2 font-normal text-sand-500 sm:hidden">Tahap {current + 1} dari {STEPS.length}</span>
      </p>
      <ol className="mt-2.5 grid grid-cols-6 gap-1.5" aria-label="Tahap pesanan">
        {STEPS.map((step, index) => (
          <li key={step} aria-current={index === current ? "step" : undefined}>
            <span className={`block h-1.5 rounded-full ${index < current ? "bg-brand-500" : index === current ? "bg-brand-700" : "bg-sand-200"}`} />
            <span className={`mt-1.5 hidden text-xs leading-4 sm:block ${index === current ? "font-bold text-brand-800" : index < current ? "text-sand-600" : "text-sand-400"}`}>{step}</span>
            <span className="sr-only sm:hidden">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
