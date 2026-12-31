import { uploadVariantImage } from "@/app/(app)/pre-orders/actions";

export const MAX_IMAGE_MB = 5;

/** Unggah satu foto produk dari browser; galat selalu dikembalikan sebagai pesan. */
export async function uploadImage(file: File, campaignId?: string): Promise<{ url?: string; error?: string }> {
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return { error: `Lebih besar dari ${MAX_IMAGE_MB} MB.` };
  const data = new FormData();
  data.set("file", file);
  if (campaignId) data.set("campaignId", campaignId);
  try {
    return await uploadVariantImage(data);
  } catch {
    return { error: "Gagal mengunggah." };
  }
}
