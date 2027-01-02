import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "Panduan Pengguna" };

type Section = { id: string; title: string; body: ReactNode };

const sections: Section[] = [
  { id: "mulai", title: "Persiapan toko", body: <>
    <ol>
      <li>Buka <Link href="/seller/profile">Profil toko</Link>, lalu isi nama, deskripsi, kontak, dan logo. Semuanya tampil di halaman toko Anda.</li>
      <li>Buka <Link href="/rekening">Rekening</Link> dan tambahkan minimal satu rekening aktif. Tanpa rekening, pembeli yang transfer manual tidak tahu harus membayar ke mana. Foto kode QRIS Anda juga bisa dipasang di sana supaya pembeli tinggal scan.</li>
    </ol>
  </> },
  { id: "batch-po", title: "Membuat Batch PO", body: <>
    <ol>
      <li>Buka <Link href="/pre-orders/baru">Pre-Order, Buat Batch PO</Link>. Isi nama, jadwal, dan cara bayar: lunas langsung, atau DP lalu pelunasan.</li>
      <li>Setelah disimpan, tambahkan produknya: harga, kuota, foto, varian, dan ukuran. Tiap varian (warna, motif, atau model) bisa diberi foto sendiri. Produk yang pernah dibuat bisa dipilih dari daftar Produk.</li>
      <li>Isi <b>harga modal</b> jika sudah tahu. Tanpa harga modal, pesanan produk itu belum masuk hitungan laba.</li>
      <li>Di tab Ringkasan, ubah tahapnya menjadi <b>Dibuka</b>. Batch PO langsung tampil di katalog dan bisa dipesan.</li>
    </ol>
    <p>Selama masih <b>Draf</b>, Batch PO tidak terlihat oleh pembeli. Saat tahapnya Anda ubah ke Produksi, Siap Kirim, atau Selesai, perubahannya otomatis tercatat di tab Timeline.</p>
  </> },
  { id: "bagikan", title: "Membagikan ke pembeli", body: <>
    <ul>
      <li><b>Link pemesanan</b> ada di tab Ringkasan setiap Batch PO. Cocok untuk grup WhatsApp dan Instagram.</li>
      <li><b>Halaman toko</b> menampilkan semua produk Anda. Buka <Link href="/seller/profile">Profil toko</Link> untuk melihat alamatnya.</li>
      <li><b><Link href="/broadcast">Broadcast</Link></b> mengirim email ke pembeli yang pernah memesan Batch PO atau produk tertentu, misalnya untuk mengingatkan pelunasan.</li>
    </ul>
    <p>Akun Seller tidak bisa berbelanja. Untuk mencoba alur pembeli, buka toko Anda di jendela penyamaran.</p>
  </> },
  { id: "pesanan", title: "Memeriksa pesanan dan pembayaran", body: <>
    <p>Semua yang menunggu keputusan Anda ada di <Link href="/verifikasi">Verifikasi</Link>:</p>
    <ul>
      <li><b>Pesanan baru</b>: setujui supaya pembeli bisa membayar.</li>
      <li><b>Pembayaran</b>: cocokkan bukti transfer atau scan QRIS toko dengan mutasi rekening. Pembayaran otomatis tidak perlu diperiksa.</li>
      <li><b>Bayar sekaligus</b>: satu transfer untuk beberapa pesanan.</li>
      <li><b>Pembatalan</b>: setujui atau tolak permintaan batal. Jika pembeli sudah membayar, kembalikan dananya lewat transfer, lalu tandai selesai.</li>
    </ul>
    <p>Untuk mencari satu pesanan, buka <Link href="/pesanan">Pesanan</Link>. Pesanan lewat WhatsApp bisa dicatat dari halaman Batch PO dengan tombol Tambah pesanan.</p>
  </> },
  { id: "chat", title: "Chat dengan pembeli", body: <>
    <p>Pembeli bisa bertanya lewat dua tombol di halaman toko, produk, dan pesanannya:</p>
    <ul>
      <li><b>Chat toko</b>: pesannya masuk ke menu <Link href="/chat">Chat</Link> dan Anda membalas di sana. Produk atau pesanan yang ditanyakan ikut terlihat.</li>
      <li><b>WhatsApp</b>: membuka percakapan ke nomor WhatsApp toko Anda.</li>
    </ul>
    <p>Keduanya menyala sejak awal dan bisa dimatikan satu per satu di <Link href="/seller/profile#chat">Profil toko</Link>. Tekan Nyalakan notifikasi di menu Chat supaya pesan baru muncul di HP atau komputer walau Serahin ditutup. Pesan yang belum dibaca lebih dari 5 menit juga dikirim ke email Anda.</p>
  </> },
  { id: "shopee", title: "Checkout lewat Shopee", body: <>
    <p>Jika sebagian harga dibayar di Shopee, isi link produk dan nominalnya saat membuat atau mengubah Batch PO. Tagihan di Serahin otomatis dikurangi sebesar nominal itu. Pembeli tidak perlu mengunggah bukti Shopee, dan Anda tidak perlu memverifikasinya di Serahin.</p>
  </> },
  { id: "reseller", title: "Reseller", body: <>
    <p>Reseller adalah pembeli yang mendapat harga khusus di toko Anda. Satu pembeli bisa menjadi reseller di banyak toko, dan harga tiap toko terpisah.</p>
    <ol>
      <li>Pembeli mengajukan lewat halaman toko Anda, atau Anda menunjuknya langsung di <Link href="/reseller">Reseller</Link> dengan email akunnya. Pembeli yang pernah memesan juga bisa ditunjuk dari <Link href="/pembeli">Pembeli</Link>.</li>
      <li>Isi harganya di tab <Link href="/reseller?tab=harga">Harga reseller</Link>, per Batch PO. Harga ini sama untuk semua reseller dan harus di bawah harga normal. Produk yang dikosongkan memakai harga normal.</li>
      <li>Reseller melihat dan membayar harga itu setelah masuk ke akunnya. Pembeli lain tetap melihat harga normal.</li>
    </ol>
    <p>Promo dan harga reseller tidak digabung: tiap produk memakai harga yang paling murah. Mengubah harga atau mengakhiri reseller tidak mengubah pesanan yang sudah dibuat.</p>
  </> },
  { id: "pengiriman", title: "Pengiriman", body: <>
    <p>Pembeli memilih Shopee atau ekspedisi saat melunasi. Untuk ekspedisi, isi nomor resi di detail pesanan setelah paket dikirim. Pembeli langsung bisa melihatnya.</p>
  </> },
  { id: "keuangan", title: "Membaca keuangan", body: <>
    <ul>
      <li><b>Dana masuk</b> adalah pembayaran yang sudah terverifikasi.</li>
      <li><b>Laba</b> adalah dana masuk dikurangi harga modal, pengembalian dana, dan biaya lain yang Anda catat.</li>
      <li><b>Tagihan pembeli</b> adalah sisa yang belum dibayar, tidak termasuk bagian yang dibayar di Shopee.</li>
    </ul>
    <p>Buka <Link href="/keuangan">Keuangan</Link> untuk rinciannya. Pesanan yang harga modalnya belum diisi ditandai di sana. Pembayaran ke vendor dicatat dari halaman <Link href="/vendor">Vendor</Link>.</p>
  </> },
  { id: "pertanyaan", title: "Mengurangi pertanyaan berulang", body: <>
    <p>Tulis jawaban untuk pertanyaan yang sering masuk di <Link href="/konten/faq">FAQ</Link>. Jawabannya tampil di halaman Batch PO.</p>
  </> },
];

export default function PanduanPenggunaPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Panduan Pengguna" description="Cara menjalankan toko di Serahin, dari persiapan sampai menghitung laba." />
      <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Daftar isi" className="rounded-2xl border border-sand-200 bg-white p-2 shadow-sm lg:sticky lg:top-24">
          <ul>
            {sections.map((section) => <li key={section.id}><a href={`#${section.id}`} className="flex min-h-10 items-center rounded-xl px-3 text-sm font-bold text-sand-700 hover:bg-brand-50 hover:text-brand-800">{section.title}</a></li>)}
          </ul>
        </nav>
        <Card className="divide-y divide-sand-100">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24 p-4 sm:p-6">
              <h2 className="text-lg font-extrabold text-sand-900">{section.title}</h2>
              <div className="mt-2 max-w-prose space-y-3 text-[15px] leading-7 text-sand-700 [&_a]:font-bold [&_a]:text-brand-700 [&_a:hover]:underline [&_b]:text-sand-900 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{section.body}</div>
            </section>
          ))}
          <p className="p-4 text-sm text-sand-600 sm:p-6">Belum terjawab? Tulis di <Link href="/kritik-saran" className="font-bold text-brand-700 hover:underline">Kritik &amp; Saran</Link>.</p>
        </Card>
      </div>
    </div>
  );
}
