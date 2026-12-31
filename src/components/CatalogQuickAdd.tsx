"use client";

import { useState } from "react";
import { CartIcon } from "@/components/brand";
import { ChoiceGroup } from "@/components/buyer/ChoiceGroup";
import { QuantityStepper } from "@/components/buyer/QuantityStepper";
import { UnitPrice } from "@/components/buyer/UnitPrice";
import { useCart } from "@/components/CartProvider";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { ProductThumb } from "@/components/ProductThumb";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { WorkspaceDialog } from "@/components/ui/WorkspaceDialog";
import { formatTanggalPendek } from "@/lib/format";
import { pickPricing, promoCanWin, promoText, type PricingFields } from "@/lib/quantity-promo";
import { galleryOf, imagesOf, type VariantImages } from "@/lib/variant-images";

type Props = {
  event: { salesEventId: string; eventTitle: string; formToken: string; sellerId?: string | null; sellerName: string; endsAt: string };
  item: PricingFields & { variantId: string; name: string; price: number; image?: string | null; colors?: string[]; colorImages?: VariantImages; sizes?: string[]; quotaRemaining: number };
  /** Varian yang fotonya sedang dilihat di kartu. */
  picked?: string;
};

/** Tombol keranjang di kartu katalog: pilih varian dan jumlah tanpa meninggalkan katalog. */
export function CatalogQuickAdd({ role, ...props }: Props & { role?: string }) {
  const [open, setOpen] = useState(false);
  if (role === "SELLER") return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun-200 text-sand-900 transition hover:bg-sun-300"
        aria-haspopup="dialog"
        aria-label={`Tambah ${props.item.name} ke keranjang`}
        title="Tambah ke keranjang"
      >
        <CartIcon className="h-5 w-5" />
      </button>
      {open && <AddToCartSheet {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function AddToCartSheet({ event, item, picked, onClose }: Props & { onClose: () => void }) {
  const { addItem, carts } = useCart();
  const toast = useToast();
  const [color, setColor] = useState(item.colors?.length === 1 ? item.colors[0] : picked ?? "");
  const [size, setSize] = useState(item.sizes?.length === 1 ? item.sizes[0] : "");
  const [quantity, setQuantity] = useState(1);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const images = galleryOf(item.image ? [item.image] : [], item.colorImages, color);
  const image = images[0] ?? null;
  const inCart = carts.find((cart) => cart.salesEventId === event.salesEventId)?.items.reduce((sum, line) => sum + (line.variantId === item.variantId ? line.quantity : 0), 0) ?? 0;
  const max = item.quotaRemaining - inCart;
  const missing = [item.colors?.length && !color ? "varian" : "", item.sizes?.length && !size ? "ukuran" : ""].filter(Boolean).join(" dan ");
  const promo = promoCanWin(item) ? promoText(item) : null;

  async function add() {
    if (missing) return toast.warning(`Pilih ${missing} dulu.`);
    setBusy(true);
    await addItem(event, {
      variantId: item.variantId,
      name: item.name,
      price: item.price,
      ...pickPricing(item),
      quantity,
      selectedColor: color || undefined,
      selectedSize: size || undefined,
      image: item.image,
      colors: item.colors,
      colorImages: item.colorImages,
      sizes: item.sizes,
    });
    onClose();
  }

  return (
    <WorkspaceDialog
      narrow
      title={item.name}
      onClose={onClose}
      footer={<Button type="button" loading={busy} disabled={max <= 0} onClick={() => void add()} className="min-h-12 w-full text-base">{max > 0 ? "Masukkan keranjang" : "Semua sisa kuota sudah di keranjang"}</Button>}
    >
      <div className="flex gap-4">
        <button type="button" onClick={() => setPreview(true)} disabled={!image} aria-label="Perbesar foto" className="h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-sand-200 bg-sand-100">
          <ProductThumb key={image} size={112} src={image} alt="" className="h-full w-full object-cover" iconClassName="h-10 w-10" />
        </button>
        <div className="min-w-0 self-center">
          <UnitPrice size="lg" price={item.price} resellerPrice={item.resellerPrice} />
          <p className="mt-1.5 text-sm text-sand-600"><span className={item.quotaRemaining <= 10 ? "font-bold text-accent-700" : ""}>Sisa {item.quotaRemaining}</span> · PO ditutup {formatTanggalPendek(event.endsAt)}</p>
          {inCart > 0 && <p className="mt-0.5 text-sm text-sand-600">{inCart} sudah di keranjang</p>}
        </div>
      </div>
      {promo && <p className="mt-4 rounded-xl bg-sun-100 px-4 py-2.5 text-sm font-semibold leading-6 text-sand-900">Promo: {promo}.</p>}
      <div className="mt-5 space-y-5">
        {item.colors?.length ? <ChoiceGroup label="Varian" name={`warna-${item.variantId}`} value={color} onChange={setColor} options={item.colors.map((name) => ({ value: name, label: name, image: imagesOf(item.colorImages, name)[0] }))} /> : null}
        {item.sizes?.length ? <ChoiceGroup label="Ukuran" name={`ukuran-${item.variantId}`} value={size} onChange={setSize} options={item.sizes.map((name) => ({ value: name, label: name }))} /> : null}
        <div className="flex items-center justify-between gap-4 border-t border-sand-100 pt-4">
          <span className="text-sm font-bold text-sand-900">Jumlah</span>
          <QuantityStepper value={quantity} label={item.name} min={1} max={Math.max(1, max)} onChange={setQuantity} />
        </div>
      </div>
      {preview && image && <ImagePreviewModal images={images} title={color || item.name} onClose={() => setPreview(false)} />}
    </WorkspaceDialog>
  );
}
