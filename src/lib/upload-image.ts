import { uploadVariantImage } from "@/app/(app)/pre-orders/actions";
import { prepareUpload } from "@/lib/upload";

/** Kompres lalu unggah satu foto produk dari browser; galat selalu dikembalikan sebagai pesan. */
export async function uploadImage(picked: File, campaignId?: string): Promise<{ url?: string; error?: string }> {
  const { file, error } = await prepareUpload(picked);
  if (error !== undefined) return { error };
  const data = new FormData();
  data.set("file", file);
  if (campaignId) data.set("campaignId", campaignId);
  try {
    return await uploadVariantImage(data);
  } catch {
    return { error: "Gagal mengunggah." };
  }
}
