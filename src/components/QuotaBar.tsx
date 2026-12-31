import { persenKuotaColor } from "@/lib/dashboard-ui";

/** Kuota terisi. Terisi melebihi kuota ditulis jelas, bukan sekadar persen. */
export function QuotaBar({ filled, quota }: { filled: number; quota: number }) {
  const percent = quota > 0 ? Math.round((filled / quota) * 100) : 0;
  return (
    <div className="min-w-0">
      <p className="text-sm tabular-nums text-sand-800"><b>{filled}</b> dari {quota}{filled > quota && quota > 0 && <span className="ml-1.5 text-xs font-bold text-accent-700">lebih {filled - quota}</span>}</p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand-100"><div className={`h-full rounded-full ${persenKuotaColor(percent)}`} style={{ width: `${Math.min(100, percent)}%` }} /></div>
    </div>
  );
}
