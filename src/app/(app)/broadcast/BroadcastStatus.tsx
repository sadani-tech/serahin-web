import { Pill } from "@/components/page";

const STATUS: Record<string, { label: string; tone: "default" | "info" | "good" | "danger" | "muted" }> = {
  DRAFT: { label: "Draf", tone: "default" },
  READY: { label: "Dalam antrean", tone: "info" },
  SENDING: { label: "Sedang dikirim", tone: "info" },
  COMPLETED: { label: "Selesai", tone: "good" },
  PARTIAL_FAILED: { label: "Sebagian gagal", tone: "danger" },
  CANCELLED: { label: "Dibatalkan", tone: "muted" },
};

export function Status({ value }: { value: string }) {
  return <Pill tone={STATUS[value]?.tone}>{STATUS[value]?.label ?? value}</Pill>;
}
