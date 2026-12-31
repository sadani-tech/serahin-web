import { formatRupiah } from "@/lib/format";

const SIZE = {
  md: { price: "mt-1.5 text-base sm:text-lg", normal: "text-xs", note: "text-xs" },
  lg: { price: "mt-2 text-2xl", normal: "text-base", note: "mt-0.5 text-sm" },
};

/** Harga satu barang. Reseller aktif melihat harga khususnya, dengan harga normal dicoret. */
export function UnitPrice({ price, resellerPrice, size = "md" }: { price: number; resellerPrice?: number | null; size?: keyof typeof SIZE }) {
  const reseller = resellerPrice != null && resellerPrice < price;
  const text = SIZE[size];
  return (
    <>
      <p className={`font-extrabold text-brand-700 ${text.price}`}>
        {formatRupiah(reseller ? resellerPrice : price)}
        {reseller && <s className={`ml-1.5 font-semibold text-sand-400 ${text.normal}`}><span className="sr-only">Harga normal </span>{formatRupiah(price)}</s>}
      </p>
      {reseller && <p className={`font-bold text-brand-700 ${text.note}`}>Harga reseller Anda</p>}
    </>
  );
}
