/** Foto per varian (warna, motif, model), mis. { "Hitam": ["/uploads/a.jpg"] }. */
export type VariantImages = Record<string, string[]>;

/** Foto milik satu varian; kosong bila varian itu memakai foto produk. */
export function imagesOf(images: VariantImages | null | undefined, name: string | null | undefined): string[] {
  const own = name ? images?.[name] : undefined;
  return Array.isArray(own) ? own : [];
}

/**
 * Urutan foto yang dilihat pembeli. Varian terpilih menampilkan fotonya sendiri
 * dulu, lalu foto produk. Tanpa pilihan: foto produk, lalu satu foto tiap varian.
 */
export function galleryOf(productImages: string[] | undefined, images: VariantImages | null | undefined, selected?: string | null): string[] {
  const own = imagesOf(images, selected);
  const product = productImages ?? [];
  const others = selected && (own.length || product.length) ? [] : Object.values(images ?? {}).flatMap((list) => list.slice(0, 1));
  return [...new Set([...own, ...product, ...others])];
}

/** Baca foto varian dari isian formulir; nilai yang tidak dikenali diabaikan. */
export function parseVariantImages(value: FormDataEntryValue | null): VariantImages {
  try {
    const parsed: unknown = JSON.parse(String(value ?? "{}"));
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([name, list]) => (Array.isArray(list) ? [[name, list.map(String)]] : [])));
  } catch {
    return {};
  }
}
