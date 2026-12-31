"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductImage } from "@/components/ProductImage";

// Host yang terdaftar di `images.remotePatterns` (next.config.ts).
const OPTIMIZED = /^https:\/\/api-serahin(-dev)?\.suraise\.com\//;

/** Lebar foto di grid produk: 2 kolom di HP, 3 di tablet, 4 di desktop. */
export const GRID_PHOTO_SIZES = "(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw";

/**
 * Foto produk seukuran tempatnya. Foto unggahan bisa berukuran beberapa MB, jadi
 * yang dimuat adalah versi kecilnya; foto asli hanya dipakai bila versi kecil
 * tidak tersedia. Isi `sizes` bila lebarnya mengikuti layar.
 */
export function ProductThumb({ src, alt = "", size, sizes, className = "", iconClassName }: { src?: string | null; alt?: string; size: number; sizes?: string; className?: string; iconClassName?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed || !OPTIMIZED.test(src)) return <ProductImage src={src} alt={alt} className={className} iconClassName={iconClassName} />;
  return <Image src={src} alt={alt} width={size} height={size} sizes={sizes} onError={() => setFailed(true)} className={className} />;
}
