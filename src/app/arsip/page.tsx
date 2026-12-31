import { permanentRedirect } from "next/navigation";

/** Arsip kini menjadi tab "Sudah ditutup" di katalog; tautan lama tetap berfungsi. */
export default function ArchivePage() {
  permanentRedirect("/catalog?status=closed");
}
