import type { ImportMode, ImportStatus } from "@/lib/types";

export const IMPORT_MODE_LABEL: Record<ImportMode, string> = {
  KAMPANYE_PENUH: "Batch PO baru dan pesanannya",
  PESANAN: "Pesanan ke Batch PO",
  LEGACY: "Data Google Form",
};

export const IMPORT_STATUS_LABEL: Record<ImportStatus, string> = {
  BERHASIL: "Berhasil",
  DIROLLBACK: "Dibatalkan",
};
