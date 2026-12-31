"use client";

import { useId, useState, type Dispatch, type SetStateAction } from "react";
import { PageIcon } from "@/components/page";
import { ProductThumb } from "@/components/ProductThumb";
import { useToast } from "@/components/Toast";
import { Button, Input } from "@/components/ui";
import { uploadImage } from "@/lib/upload-image";
import { imagesOf, type VariantImages } from "@/lib/variant-images";

const PHOTO = "h-16 w-16 rounded-xl object-cover ring-1 ring-sand-200";

/** Daftar varian (warna, motif, model) beserta foto masing-masing. */
export function VariantOptionsInput({ names, onNamesChange, images, onImagesChange, productImages, campaignId, onUploading }: {
  names: string[];
  onNamesChange: Dispatch<SetStateAction<string[]>>;
  images: VariantImages;
  onImagesChange: Dispatch<SetStateAction<VariantImages>>;
  /** Foto produk yang sudah ada, supaya bisa ditandai untuk varian tanpa diunggah ulang. */
  productImages: string[];
  campaignId?: string;
  onUploading?: (change: number) => void;
}) {
  const [text, setText] = useState("");
  const [picking, setPicking] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, number>>({});
  const toast = useToast();
  const labelId = useId();

  function add() {
    const name = text.trim();
    if (name && !names.some((other) => other.toLowerCase() === name.toLowerCase())) onNamesChange([...names, name]);
    setText("");
  }

  // Selalu berdasarkan nilai terbaru: beberapa unggahan bisa selesai hampir bersamaan.
  const change = (name: string, update: (list: string[]) => string[]) =>
    onImagesChange((current) => ({ ...current, [name]: [...new Set(update(imagesOf(current, name)))] }));
  const toggle = (name: string, url: string) =>
    change(name, (list) => (list.includes(url) ? list.filter((other) => other !== url) : [...list, url]));

  async function upload(name: string, files: File[]) {
    const count = (amount: number) => {
      setBusy((current) => ({ ...current, [name]: (current[name] ?? 0) + amount }));
      onUploading?.(amount);
    };
    count(files.length);
    await Promise.all(files.map(async (file) => {
      const { url, error } = await uploadImage(file, campaignId);
      if (url) change(name, (list) => [...list, url]);
      else toast.error(`${file.name}: ${error ?? "gagal diunggah."}`);
      count(-1);
    }));
  }

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="text-sm font-semibold text-sand-700">Varian</p>
      <p className="mb-2 mt-0.5 text-xs leading-5 text-sand-500">Warna, motif, atau model. Tiap varian bisa punya foto sendiri. Varian tanpa foto memakai foto produk.</p>
      {names.length > 0 && (
        <ul className="mb-3 divide-y divide-sand-100 rounded-2xl border border-sand-200">
          {names.map((name) => {
            const photos = imagesOf(images, name);
            return (
              <li key={name} className="p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 break-words text-sm font-bold text-sand-900">{name}</p>
                  <button type="button" onClick={() => onNamesChange(names.filter((other) => other !== name))} aria-label={`Hapus varian ${name}`} className="-my-1 min-h-9 shrink-0 px-1 text-sm font-bold text-sand-500 hover:text-rose-700">Hapus</button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {photos.map((url, index) => (
                    <span key={url} className="relative">
                      <ProductThumb src={url} alt={`Foto ${index + 1} varian ${name}`} size={64} className={PHOTO} />
                      <button type="button" onClick={() => toggle(name, url)} aria-label={`Hapus foto ${index + 1} varian ${name}`} className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-sand-900 text-sm font-bold text-white shadow">×</button>
                    </span>
                  ))}
                  <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-sand-400 bg-sand-50 text-xs font-bold text-sand-700 hover:border-brand-600 hover:text-brand-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500">
                    {busy[name] ? <span role="status">Mengunggah…</span> : <><span aria-hidden="true" className="text-lg leading-none">+</span>Foto</>}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Unggah foto varian ${name}`}
                      onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; void upload(name, files); }}
                      className="sr-only"
                    />
                  </label>
                  {productImages.length > 0 && (
                    <button type="button" onClick={() => setPicking(picking === name ? null : name)} aria-expanded={picking === name} className="min-h-9 px-1 text-sm font-bold text-brand-700 hover:underline">{picking === name ? "Selesai memilih" : "Pilih dari foto produk"}</button>
                  )}
                </div>
                {picking === name && (
                  <ul className="mt-3 flex flex-wrap gap-2 rounded-xl bg-sand-50 p-2.5" aria-label={`Foto produk untuk varian ${name}`}>
                    {productImages.map((url, index) => {
                      const chosen = photos.includes(url);
                      return (
                        <li key={url}>
                          <button type="button" onClick={() => toggle(name, url)} aria-pressed={chosen} aria-label={`Foto produk ${index + 1}`} className={`relative block rounded-xl ring-2 ring-offset-1 ${chosen ? "ring-brand-600" : "ring-transparent hover:ring-sand-300"}`}>
                            <ProductThumb src={url} size={64} className={PHOTO} />
                            {chosen && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white"><PageIcon name="check" className="h-3 w-3" /></span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex gap-2">
        <Input value={text} aria-label="Nama varian" onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="Contoh: Hitam atau Motif bunga" />
        <Button type="button" variant="secondary" onClick={add} className="shrink-0">Tambah</Button>
      </div>
    </div>
  );
}
