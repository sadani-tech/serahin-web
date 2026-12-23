import type { MetadataRoute } from "next";

// Web App Manifest — membuat Serahin bisa di-"Install app"/"Add to Home
// Screen" di Android (Chrome) dan menampilkan ikon+nama yang benar saat
// ditambahkan ke layar utama. Dipakai di /panduan/aplikasi (v2.3.9).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Serahin — Pre-Order Lebih Rapi",
    short_name: "Serahin",
    description: "Kelola Pre-Order/Batch PO, pembayaran, dan pesanan Buyer dalam satu tempat.",
    // `id` tetap "/" supaya aplikasi yang sudah terpasang tidak dianggap baru.
    // `?source=pwa` membuat proxy membuka dashboard sesuai peran saat login.
    id: "/",
    lang: "id",
    start_url: "/?source=pwa",
    display: "standalone",
    background_color: "#f7f9ec",
    theme_color: "#336635",
    shortcuts: [
      { name: "Pesanan saya", short_name: "Pesanan", url: "/account" },
      { name: "Keranjang", url: "/cart" },
      { name: "Katalog", url: "/catalog" },
    ],
    icons: [
      { src: "/icon.png", sizes: "1254x1254", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "1254x1254", type: "image/png", purpose: "maskable" },
    ],
  };
}
