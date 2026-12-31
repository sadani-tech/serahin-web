/**
 * Konstanta & helper murni untuk tampilan dashboard — TIDAK boleh mengimpor
 * apa pun dari `@/lib/api` (yang memakai `next/headers`, server-only).
 * File ini aman diimpor dari komponen client (mis. DashboardSection.tsx).
 */

export const NEAR_DEADLINE_DAYS = 7;
export const STALE_TIMELINE_DAYS = 7;

export function persenKuotaColor(persen: number): string {
  // Kuota penuh adalah kabar baik; merah hanya untuk hal yang bermasalah.
  if (persen > 100) return "bg-accent-500";
  if (persen >= 75) return "bg-sun-400";
  return "bg-brand-500";
}
