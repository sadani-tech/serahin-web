"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CartIcon } from "@/components/brand";
import { QuantityStepper } from "@/components/buyer/QuantityStepper";
import { UnitPrice } from "@/components/buyer/UnitPrice";
import { PageIcon } from "@/components/page";
import { ProductImage } from "@/components/ProductImage";
import { ProductThumb } from "@/components/ProductThumb";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { useCart } from "@/components/CartProvider";
import { useToast } from "@/components/Toast";
import { Button, Select } from "@/components/ui";
import { useNavLoading } from "@/hooks/useNavLoading";
import { formatRupiah, formatTanggalPendek } from "@/lib/format";
import type { PublicProduct } from "@/lib/public-product";
import { pickPricing, promoCanWin, promoText } from "@/lib/quantity-promo";
import { galleryOf, imagesOf } from "@/lib/variant-images";

/** Pilihan sedikit ditampilkan langsung; selebihnya memakai daftar. */
const MAX_CHIPS = 8;

export function ProductDetailClient({
  product,
  initialVariantId,
  initialColor,
  role,
  description,
}: {
  product: PublicProduct;
  initialVariantId?: string;
  /** Pilihan yang sudah ditekan di kartu katalog. */
  initialColor?: string;
  /** Seller tidak berbelanja sebagai Buyer (v2.3.9 FR-42.11). */
  role?: string;
  description?: ReactNode;
}) {
  const { navigate } = useNavLoading();
  const available = product.variants.filter((variant) => variant.offering);
  const initialVariant = available.find((variant) => variant.id === initialVariantId);
  const [variantId, setVariantId] = useState(
    initialVariant?.id ?? available[0]?.id ?? product.variants[0]?.id ?? "",
  );
  const [salesEventId, setSalesEventId] = useState("");
  const variant = useMemo(() => product.variants.find((item) => item.id === variantId) ?? product.variants[0], [product.variants, variantId]);
  const [color, setColor] = useState(initialColor && variant?.colors.includes(initialColor) ? initialColor : "");
  const [size, setSize] = useState("");
  const [imageIndex, setImageIndex] = useState(0);
  const [preview, setPreview] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();
  const toast = useToast();
  const options = useRef<HTMLDivElement>(null);
  const offerings = variant?.offerings?.length ? variant.offerings : variant?.offering ? [variant.offering] : [];
  const offering = offerings.find((item) => item.salesEventId === salesEventId) ?? offerings[0];
  const images = galleryOf(variant?.images, variant?.colorImages, color);
  const image = images[imageIndex] ?? images[0] ?? null;
  const isSeller = role === "SELLER";
  const maxQuantity = Math.max(1, offering?.quotaRemaining ?? 1);
  const canOrder = !isSeller && Boolean(offering?.orderable && offering.quotaRemaining > 0);
  const missingOptions = [variant?.colors.length && !color ? "varian" : "", variant?.sizes?.length && !size ? "ukuran" : ""].filter(Boolean).join(" dan ");
  const unavailable = !offering?.orderable ? "Batch PO sudah ditutup" : offering.quotaRemaining <= 0 ? "Kuota habis" : null;
  const promo = offering && promoCanWin(offering) ? promoText(offering) : null;

  function changeVariant(id: string) {
    setVariantId(id);
    setSalesEventId("");
    setColor("");
    setSize("");
    setQuantity(1);
    setImageIndex(0);
  }

  async function add(goToCheckout = false) {
    if (isSeller || !variant || !offering || !canOrder) return;
    if (missingOptions) {
      toast.warning(`Pilih ${missingOptions} dulu.`);
      options.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const ok = await addItem({
      salesEventId: offering.salesEventId,
      eventTitle: offering.eventTitle,
      formToken: offering.formToken,
      sellerId: product.seller.id,
      sellerName: product.seller.businessName,
      endsAt: offering.endsAt,
    }, {
      variantId: variant.id,
      name: variant.name.toLowerCase().includes(product.name.toLowerCase()) ? variant.name : `${product.name}, ${variant.name}`,
      price: offering.price,
      ...pickPricing(offering),
      quantity,
      selectedColor: color || undefined,
      selectedSize: size || undefined,
      image: galleryOf(variant.images, variant.colorImages)[0] ?? null,
      colors: variant.colors,
      colorImages: variant.colorImages,
      sizes: variant.sizes,
    });
    if (!ok) return;
    if (goToCheckout) navigate("/cart?checkout=1");
  }

  async function share() {
    if (navigator.share) await navigator.share({ title: product.name, url: window.location.href }).catch(() => undefined);
    else window.open(`https://wa.me/?text=${encodeURIComponent(`${product.name}: ${window.location.href}`)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="space-y-3 lg:sticky lg:top-[5.5rem]">
        <button type="button" className="relative block aspect-square w-full overflow-hidden rounded-2xl border border-sand-200 bg-white" onClick={() => images.length && setPreview(true)} aria-label={images.length ? "Perbesar foto produk" : "Belum ada foto produk"}>
          <ProductImage key={image} src={image} alt={product.name} className="h-full w-full object-cover" iconClassName="h-20 w-20" />
          {images.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-sand-900/60 px-2.5 py-1 text-xs font-bold tabular-nums text-white">{Math.min(imageIndex, images.length - 1) + 1}/{images.length}</span>}
        </button>
        {images.length > 1 && (
          <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Foto produk">
            {images.map((src, index) => (
              <li key={src} className="shrink-0">
                <button type="button" onClick={() => setImageIndex(index)} aria-label={`Lihat foto ${index + 1}`} aria-pressed={index === imageIndex} className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-white ${index === imageIndex ? "border-brand-600" : "border-transparent hover:border-sand-300"}`}>
                  <ProductImage src={src} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="min-w-0 space-y-5 rounded-2xl border border-sand-200 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <Link href={`/store/${product.seller.slug}`} className="text-sm font-bold text-brand-700 hover:underline">{product.seller.businessName}</Link>
          <h1 id="pd-name" className="mt-1 text-2xl font-extrabold tracking-tight text-sand-900 sm:text-[1.75rem] sm:leading-9">{product.name}</h1>
          {offering ? <UnitPrice size="lg" price={offering.price} resellerPrice={offering.resellerPrice} /> : <p className="mt-2 text-2xl font-extrabold text-brand-700">Belum dibuka</p>}
          {offering && (
            <p className="mt-2 text-sm text-sand-600">
              <span className={offering.quotaRemaining <= 10 ? "font-bold text-accent-700" : ""}>{offering.quotaRemaining > 0 ? `Sisa ${offering.quotaRemaining}` : "Kuota habis"}</span> · PO ditutup {formatTanggalPendek(offering.endsAt)}
            </p>
          )}
          {promo && <p className="mt-3 rounded-xl bg-sun-100 px-4 py-2.5 text-sm font-semibold leading-6 text-sand-900">Promo: {promo}. Dihitung dari semua barang di Batch PO yang sama.{offering?.resellerPrice != null && " Tidak digabung dengan harga reseller."}</p>}
        </div>

        <div ref={options} className="space-y-4 border-t border-sand-100 pt-5">
          {product.variants.length > 1 && (
            product.variants.length <= MAX_CHIPS ? (
              <ChoiceGroup label="Produk" name="variant" value={variantId} onChange={changeVariant} options={product.variants.map((item) => ({ value: item.id, label: item.name, muted: !item.offering }))} />
            ) : (
              <label className="block">
                <span className="mb-2 block text-sm font-bold text-sand-900">Produk</span>
                <Select value={variantId} onChange={(e) => changeVariant(e.target.value)} className="min-h-11 w-full">
                  {product.variants.map((item) => <option key={item.id} value={item.id}>{item.name}{item.offering ? ` · ${formatRupiah(item.offering.resellerPrice ?? item.offering.price)}` : " · sudah ditutup"}</option>)}
                </Select>
              </label>
            )
          )}
          {offerings.length > 1 && (
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-sand-900">Batch PO</span>
              <Select value={offering?.salesEventId ?? ""} onChange={(e) => { setSalesEventId(e.target.value); setQuantity(1); }} className="min-h-11 w-full">
                {offerings.map((item) => <option key={item.salesEventId} value={item.salesEventId}>{item.eventTitle} · {formatRupiah(item.resellerPrice ?? item.price)} · tutup {formatTanggalPendek(item.endsAt)}</option>)}
              </Select>
            </label>
          )}
          {variant?.colors.length ? <ChoiceGroup label="Varian" name="color" value={color} onChange={(value) => { setColor(value); setImageIndex(0); }} options={variant.colors.map((item) => ({ value: item, label: item, image: imagesOf(variant.colorImages, item)[0] }))} /> : null}
          {variant?.sizes?.length ? (
            <ChoiceGroup label="Ukuran" name="size" value={size} onChange={setSize} options={variant.sizes.map((item) => ({ value: item, label: item }))} />
          ) : variant?.size ? <p className="text-sm text-sand-600">Ukuran {variant.size}</p> : null}
          {canOrder && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold text-sand-900">Jumlah</span>
              <QuantityStepper value={quantity} label={product.name} min={1} max={maxQuantity} onChange={setQuantity} />
            </div>
          )}
        </div>

        {isSeller ? (
          <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-sand-600">Akun Seller tidak bisa memesan. Masuk sebagai Buyer untuk membeli.</p>
        ) : (
          // Di HP, tombol beli menempel di tepi bawah layar supaya selalu terjangkau.
          <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-sand-200 max-lg:bg-white max-lg:px-4 max-lg:pt-3 max-lg:shadow-lg" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            <div className="flex gap-2">
              {unavailable ? (
                <Button type="button" disabled className="min-h-12 flex-1 text-base">{unavailable}</Button>
              ) : (
                <>
                  <Button type="button" variant="secondary" onClick={() => void add(false)} className="min-h-12 flex-1"><CartIcon className="h-5 w-5" />Keranjang</Button>
                  <Button type="button" onClick={() => void add(true)} className="min-h-12 flex-1 text-base">Beli sekarang</Button>
                </>
              )}
            </div>
          </div>
        )}

        {description && (
          <section aria-labelledby="pd-desc-title" className="border-t border-sand-100 pt-5">
            <h2 id="pd-desc-title" className="text-base font-extrabold text-sand-900">Tentang produk ini</h2>
            <div className="mt-2 text-sm leading-7 text-sand-700">{description}</div>
          </section>
        )}

        <button type="button" onClick={() => void share()} className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-brand-700 hover:underline"><PageIcon name="arrow" className="h-4 w-4" />Bagikan produk ini</button>
      </div>

      {preview && images.length ? <ImagePreviewModal images={images} startIndex={imageIndex} title={product.name} onClose={() => setPreview(false)} /> : null}
    </div>
  );
}

function ChoiceGroup({ label, name, value, onChange, options }: { label: string; name: string; value: string; onChange: (value: string) => void; options: { value: string; label: string; muted?: boolean; image?: string }[] }) {
  // Satu bentuk untuk semua pilihan, walau hanya sebagian yang punya foto.
  const withPhotos = options.some((option) => option.image);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-sand-900">{label}{!value && <span className="font-semibold text-accent-700"> · pilih satu</span>}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <label key={option.value} onClick={(event) => { event.preventDefault(); onChange(option.value); }} className={`inline-flex cursor-pointer items-center border text-sm font-bold transition ${!withPhotos ? "min-h-10 rounded-full px-4" : `gap-2 rounded-xl py-1 pr-3.5 ${option.image ? "pl-1" : "min-h-[3.125rem] pl-3.5"}`} has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${active ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600" : `border-sand-300 bg-white hover:border-sand-400 ${option.muted ? "text-sand-400" : "text-sand-700"}`}`}>
              <input type="radio" name={name} value={option.value} checked={active} onChange={() => onChange(option.value)} className="sr-only" />
              {option.image && <ProductThumb src={option.image} size={40} className="h-10 w-10 rounded-lg object-cover" />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
