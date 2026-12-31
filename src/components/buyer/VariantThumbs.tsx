"use client";

import { ProductThumb } from "@/components/ProductThumb";
import { imagesOf, type VariantImages } from "@/lib/variant-images";

/** Deretan foto varian di kartu produk; menekan (atau menyorot) satu foto mengganti foto kartunya. */
export function VariantThumbs({ product, names, images, selected, onSelect }: {
  product: string;
  names?: string[];
  images?: VariantImages;
  selected?: string;
  onSelect: (name: string) => void;
}) {
  const shown = (names ?? []).filter((name) => imagesOf(images, name).length);
  if (!shown.length) return null;
  return (
    <ul aria-label={`Varian ${product}`} className="-mx-1 mb-1.5 flex gap-1 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {shown.map((name) => (
        <li key={name} className="shrink-0">
          <button
            type="button"
            title={name}
            aria-label={`Lihat varian ${name}`}
            aria-pressed={selected === name}
            onClick={() => onSelect(name)}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") onSelect(name); }}
            className={`block h-10 w-10 overflow-hidden rounded-lg border-2 bg-sand-100 transition ${selected === name ? "border-brand-600" : "border-transparent hover:border-sand-300"}`}
          >
            <ProductThumb src={imagesOf(images, name)[0]} size={40} className="h-full w-full object-cover" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Nama varian yang sedang ditampilkan di foto kartu. */
export function VariantName({ children }: { children?: string }) {
  return children ? <span className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-sand-900/60 px-2.5 py-0.5 text-xs font-bold text-white">{children}</span> : null;
}
