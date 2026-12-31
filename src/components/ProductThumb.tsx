"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductImage } from "@/components/ProductImage";

// Host yang terdaftar di `images.remotePatterns` (next.config.ts).
const OPTIMIZED = /^https:\/\/api-serahin(-dev)?\.suraise\.com\//;

/**
 * Foto kecil. Foto unggahan bisa berukuran beberapa MB, jadi yang dimuat adalah
 * versi kecilnya; foto asli hanya dipakai bila versi kecil tidak tersedia.
 */
export function ProductThumb({ src, alt = "", size, className = "" }: { src: string; alt?: string; size: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !OPTIMIZED.test(src)) return <ProductImage src={src} alt={alt} className={className} />;
  return <Image src={src} alt={alt} width={size} height={size} onError={() => setFailed(true)} className={className} />;
}
