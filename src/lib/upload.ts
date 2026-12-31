import { unstable_rethrow } from "next/navigation";

/** Batas setiap file. Vercel menolak body di atas 4,5 MB sebelum Server Action sempat berjalan. */
export const UPLOAD_MAX_MB = 4;
const MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024;
const REQUEST_MAX_BYTES = 4.3 * 1024 * 1024;
const COMPRESS_ABOVE_BYTES = 300 * 1024;
const MAX_PIXELS = 4_000_000;

type Prepared = { file: File; error?: undefined } | { file?: undefined; error: string };

// Satu per satu: membuka banyak foto kamera sekaligus bisa menghabiskan memori HP.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Siapkan file pilihan pengguna sebelum dikirim. Foto dikompres di perangkat
 * sampai muat di bawah batas; PDF dikirim apa adanya. Isi file dibaca ke memori
 * karena file dari cloud atau yang berubah setelah dipilih membuat pengiriman gagal.
 */
export function prepareUpload(picked: File): Promise<Prepared> {
  const result = queue.then(async (): Promise<Prepared> => {
    let original: File;
    try {
      original = new File([await picked.arrayBuffer()], picked.name, { type: picked.type });
    } catch {
      return { error: "File tidak bisa dibaca. Simpan dulu ke galeri atau penyimpanan HP, lalu pilih ulang." };
    }
    const photo = original.type.startsWith("image/");
    const file = photo && original.size > COMPRESS_ABOVE_BYTES ? await compressPhoto(original).catch(() => original) : original;
    if (file.size > MAX_BYTES) return { error: photo ? "Foto terlalu besar dan tidak bisa dikecilkan di perangkat ini. Pakai screenshot fotonya." : `Ukuran file maksimal ${UPLOAD_MAX_MB} MB.` };
    return { file };
  });
  queue = result;
  return result;
}

/** Batasnya jumlah piksel, bukan sisi terpanjang, supaya screenshot panjang tetap terbaca. */
async function compressPhoto(original: File): Promise<File> {
  const bitmap = await createImageBitmap(original, { imageOrientation: "from-image" });
  const type = hasTransparency(original, bitmap) ? "image/webp" : "image/jpeg";
  let best = original;
  for (let pixels = MAX_PIXELS; pixels > 200_000; pixels /= 2) {
    const scale = Math.min(1, Math.sqrt(pixels / (bitmap.width * bitmap.height)));
    const { canvas, context } = createCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
    if (type === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // Safari tidak bisa menulis WebP dan memberi PNG, jadi tipe dibaca dari hasilnya.
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    if (blob && blob.size < best.size) {
      const extension = { "image/jpeg": "jpg", "image/webp": "webp" }[blob.type] ?? "png";
      best = new File([blob], `${original.name.replace(/\.[^.]+$/, "") || "foto"}.${extension}`, { type: blob.type });
    }
    if (best.size <= MAX_BYTES) break;
  }
  bitmap.close();
  return best;
}

function hasTransparency(file: File, bitmap: ImageBitmap) {
  if (file.type === "image/jpeg") return false;
  const { context } = createCanvas(64, 64);
  context.drawImage(bitmap, 0, 0, 64, 64);
  const { data } = context.getImageData(0, 0, 64, 64);
  return data.some((value, index) => index % 4 === 3 && value < 250);
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas tidak tersedia");
  return { canvas, context };
}

/** Ganti isi input file dengan hasil prepareUpload. */
export function setInputFile(input: HTMLInputElement, file: File) {
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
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
      return { error: `Total ukuran file melebihi ${UPLOAD_MAX_MB} MB. Pakai file yang lebih kecil.` } as S;
    try {
      return await action(prev, formData);
    } catch (error) {
      unstable_rethrow(error);
      console.error(error);
      return { error: "Gagal terkirim. Periksa koneksi internet Anda, lalu coba lagi." } as S;
    }
  };
}
