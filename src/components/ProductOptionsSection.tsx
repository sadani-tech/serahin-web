"use client";

import { useState } from "react";
import { FormSection } from "@/components/page";
import { ProductThumb } from "@/components/ProductThumb";
import { SizeOptionsInput } from "@/components/SizeOptionsInput";
import { VariantImagesInput } from "@/components/VariantImagesInput";
import { VariantOptionsInput } from "@/components/VariantOptionsInput";
import { imagesOf, type VariantImages } from "@/lib/variant-images";

export type ProductOptionValues = {
  images?: string[];
  warna?: string[];
  gambarWarna?: VariantImages;
  ukuranPilihan?: string[];
};

/** Bagian "Foto dan pilihan" di formulir produk (menu Produk dan produk Batch PO). */
export function ProductOptionsSection({ initial, campaignId, locked = false, onUploading }: {
  initial?: ProductOptionValues;
  campaignId?: string;
  /** Varian dan ukuran hanya ditampilkan, karena diubah dari menu Produk. */
  locked?: boolean;
  onUploading?: (change: number) => void;
}) {
  const [images, setImages] = useState(initial?.images ?? []);
  const [names, setNames] = useState(initial?.warna ?? []);
  const [variantImages, setVariantImages] = useState<VariantImages>(initial?.gambarWarna ?? {});
  const [sizes, setSizes] = useState(initial?.ukuranPilihan ?? []);

  return (
    <FormSection title="Foto dan pilihan" description={locked ? undefined : "Pembeli memilih varian dan ukuran saat memesan. Kosongkan jika tidak ada pilihan."}>
      <div className="space-y-5">
        <VariantImagesInput value={images} onChange={setImages} campaignId={campaignId} onUploading={onUploading} />
        {locked ? (
          <>
            {names.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-sand-700">Varian</p>
                <ul className="flex flex-wrap gap-2">
                  {names.map((name) => {
                    const photo = imagesOf(variantImages, name)[0];
                    return <li key={name} className="flex min-h-10 items-center gap-2 rounded-xl border border-sand-200 px-2.5 py-1.5 text-sm font-semibold text-sand-700">{photo && <ProductThumb src={photo} size={32} className="h-8 w-8 rounded-lg object-cover" />}{name}</li>;
                  })}
                </ul>
              </div>
            )}
            {sizes.length > 0 && <p className="text-sm text-sand-700"><span className="font-semibold">Pilihan ukuran:</span> {sizes.join(", ")}</p>}
          </>
        ) : (
          <>
            <VariantOptionsInput names={names} onNamesChange={setNames} images={variantImages} onImagesChange={setVariantImages} productImages={images} campaignId={campaignId} onUploading={onUploading} />
            <SizeOptionsInput value={sizes} onChange={setSizes} />
          </>
        )}
      </div>
      <input type="hidden" name="imagesJson" value={JSON.stringify(images)} />
      <input type="hidden" name="warnaJson" value={JSON.stringify(names)} />
      <input type="hidden" name="gambarWarnaJson" value={JSON.stringify(variantImages)} />
      <input type="hidden" name="ukuranPilihanJson" value={JSON.stringify(sizes)} />
    </FormSection>
  );
}
