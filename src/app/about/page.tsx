import type { Metadata } from "next";
import { PublicPageShell } from "@/components/PublicPageShell";
import { publicSite } from "@/lib/public-site";

export const metadata: Metadata = {
  title: "Tentang Serahin",
  description: "Tentang Serahin dan layanan pengelolaan produk pre-order.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <PublicPageShell
      title="Pre-order yang lebih mudah dipahami dan dipantau"
      intro="Serahin membantu penjual mengelola pre-order dan memberi pembeli alur pemesanan yang jelas dari katalog hingga pengiriman."
    >
      <h2>Apa itu Serahin?</h2>
      <p>
        Serahin adalah produk digital yang dioperasikan oleh {publicSite.legalName}.
        Melalui Serahin, penjual dapat membuka Batch PO,
        mencatat kuota dan varian, mengelola pembayaran, serta memberikan update
        produksi dan pengiriman kepada pembeli.
      </p>
      <h2>Cara layanan bekerja</h2>
      <p>
        Pembeli memilih produk dari Batch PO yang sedang dibuka, masuk ke
        akunnya, lalu membayar dengan metode yang tersedia. Setelah itu
        pembayaran, produksi, dan pengiriman bisa dipantau dari menu Pesanan
        saya.
      </p>
      <h2>Karakteristik pre-order</h2>
      <p>
        Produk pre-order dapat memerlukan waktu produksi setelah periode
        pemesanan ditutup. Harga, batas waktu, estimasi produksi, metode pembayaran,
        dan informasi pengiriman mengikuti keterangan masing-masing Batch PO.
      </p>
      <h2>Operator</h2>
      <p>
        {publicSite.legalName}<br />
        {publicSite.location}<br />
        <a href={`mailto:${publicSite.email}`}>{publicSite.email}</a>
      </p>
    </PublicPageShell>
  );
}
