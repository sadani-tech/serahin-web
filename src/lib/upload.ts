import { unstable_rethrow } from "next/navigation";

/** Vercel menolak body di atas 4,5 MB sebelum Server Action sempat berjalan. */
export const PROOF_MAX_MB = 4;
const REQUEST_MAX_BYTES = 4.3 * 1024 * 1024;
const COMPRESS_ABOVE_BYTES = 1024 * 1024;
const MAX_PIXELS = 4_000_000;

export const UPLOAD_UNREADABLE_MESSAGE =
  "File tidak bisa dibaca. Simpan dulu ke galeri atau penyimpanan HP, lalu pilih ulang.";
export const UPLOAD_TOO_LARGE_MESSAGE = `Ukuran file melebihi ${PROOF_MAX_MB}MB. Pakai screenshot atau file yang lebih kecil.`;

/**
 * Siapkan bukti sebelum dikirim: isi file dibaca ke memori (file dari cloud
 * atau yang berubah setelah dipilih membuat pengiriman gagal), dan gambar besar
 * dikecilkan. Batasnya jumlah piksel, bukan sisi terpanjang, supaya screenshot
 * panjang tetap terbaca. Melempar bila file tidak bisa dibaca.
 */
export async function prepareProofFile(file: File): Promise<File> {
  const bytes = await file.arrayBuffer();
  const original = new File([bytes], file.name, { type: file.type });
  if (!file.type.startsWith("image/") || bytes.byteLength <= COMPRESS_ABOVE_BYTES) return original;
  try {
    const bitmap = await createImageBitmap(original, { imageOrientation: "from-image" });
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return original;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= bytes.byteLength) return original;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "bukti"}.jpg`, { type: "image/jpeg" });
  } catch {
    return original;
  }
}

/**
 * Bungkus Server Action yang membawa file: kegagalan kirim (koneksi putus,
 * ditolak hosting) menjadi pesan di form, bukan halaman error. Redirect dari
 * action tetap diteruskan ke Next.js.
 */
export function withUploadGuard<S extends { error?: string } | undefined>(
  action: (prev: S, formData: FormData) => Promise<S>,
) {
  return async (prev: S, formData: FormData): Promise<S> => {
    let total = 0;
    for (const value of formData.values()) total += typeof value === "string" ? value.length : value.size;
    if (total > REQUEST_MAX_BYTES)
      return { error: `Total ukuran file melebihi ${PROOF_MAX_MB}MB. Pakai screenshot atau file yang lebih kecil.` } as S;
    try {
      return await action(prev, formData);
    } catch (error) {
      unstable_rethrow(error);
      console.error(error);
      return { error: "Gagal terkirim. Periksa koneksi internet Anda, lalu coba lagi." } as S;
    }
  };
}
