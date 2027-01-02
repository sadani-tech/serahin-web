/**
 * Konten Support Assistant Seller — skenario tanya-jawab murni statis
 * (BUKAN AI, BUKAN diteruskan ke Admin internal). Mengambil langsung dari
 * fitur-fitur yang sudah ada di Seller Workspace, plus bagian "Untuk Buyer"
 * supaya Seller bisa menjelaskan alur sisi Buyer ke pelanggannya sendiri.
 *
 * Tambah skenario baru dengan menambah entri `qa` di kategori terkait —
 * tidak perlu ubah komponen widget-nya (lihat SellerAssistantWidget.tsx).
 */

export type AssistantQA = { q: string; a: string };
export type AssistantCategory = {
  id: string;
  label: string;
  /** Nama ikon dari IconSprite (lihat src/components/revamp/IconSprite.tsx). */
  icon: string;
  qa: AssistantQA[];
};

export const SELLER_ASSISTANT_CATEGORIES: AssistantCategory[] = [
  {
    id: "pre-order",
    label: "Pre-Order",
    icon: "store",
    qa: [
      {
        q: "Bagaimana cara membuat Batch PO baru?",
        a: "Buka Pre-Order, lalu tekan \"+ Buat Batch PO\". Isi nama, jadwal, dan cara bayar: lunas langsung, atau DP lalu pelunasan. Setelah disimpan, tambahkan minimal satu produk di tab Produk. Sebelum ada produk, Batch PO masih Draf dan tidak terlihat pembeli.",
      },
      {
        q: "Kenapa Batch PO saya tidak bisa menerima pesanan?",
        a: "Batch PO menerima pesanan selama tahapnya Dibuka dan masih ada produk aktif yang kuotanya tersisa. Periksa tahapnya di tab Ringkasan, lalu periksa kuota dan status produk di tab Produk.",
      },
      {
        q: "Bisa menduplikasi Batch PO yang sudah ada?",
        a: "Bisa. Buka Batch PO-nya, tekan tombol Lainnya, lalu pilih \"Duplikasi Batch PO\". Nama, cara bayar, dan produknya ikut disalin. Pesanan dan timeline lama tidak ikut.",
      },
      {
        q: "Apa beda Dibuka, Ditutup, Produksi, Siap Kirim, dan Selesai?",
        a: "Dibuka: masih menerima pesanan. Ditutup: tidak menerima pesanan baru. Produksi dan Siap Kirim: tahap pengerjaan barang, Anda yang mengubahnya di tab Ringkasan. Selesai: semua pesanan sudah diterima pembeli.",
      },
    ],
  },
  {
    id: "produk",
    label: "Produk",
    icon: "box-eye",
    qa: [
      {
        q: "Apa gunanya menu Produk?",
        a: "Menu Produk menyimpan semua produk toko Anda. Buat produk sekali, lalu pakai lagi di Batch PO berikutnya tanpa mengetik ulang nama, kategori, dan foto.",
      },
      {
        q: "Apa beda \"Produk baru\" dan \"Dari daftar Produk\" saat menambah produk ke Batch PO?",
        a: "\"Produk baru\" membuat produk yang belum pernah ada. \"Dari daftar Produk\" memakai produk yang sudah tersimpan, jadi Anda cukup mengisi harga jual, kuota, dan harga modal untuk Batch PO ini.",
      },
      {
        q: "Bagaimana memberi foto untuk tiap varian?",
        a: "Buka formulir produknya, lalu tambahkan varian di bagian \"Foto dan pilihan\", misalnya Hitam atau Motif bunga. Di bawah nama varian, unggah fotonya atau pilih dari foto produk yang sudah ada. Di katalog, pembeli bisa menekan foto varian untuk melihatnya. Varian tanpa foto memakai foto produk.",
      },
      {
        q: "Kenapa produk tidak bisa saya hapus?",
        a: "Produk yang pernah dipakai di Batch PO tidak bisa dihapus supaya riwayat pesanannya tetap utuh. Buka produknya, lalu tekan Nonaktifkan.",
      },
      {
        q: "Di mana melihat Batch PO yang memakai satu produk?",
        a: "Buka Produk, tekan nama produknya, lalu lihat bagian \"Dipakai di Batch PO\". Harga dan kuota di setiap Batch PO ada di sana.",
      },
    ],
  },
  {
    id: "pesanan",
    label: "Pesanan",
    icon: "truck",
    qa: [
      {
        q: "Bagaimana urutan status pesanan?",
        a: "Pesanan mengikuti tahap Batch PO: PO Dibuka, PO Ditutup, Produksi, Siap Kirim, Pengiriman, lalu Selesai. Jika satu pesanan berbeda dari yang lain, ubah statusnya di halaman detail pesanan. Status pembayaran dihitung terpisah: Belum Bayar, DP Diterima, atau Lunas.",
      },
      {
        q: "Pembeli sudah transfer, kenapa statusnya belum Lunas?",
        a: "Transfer manual baru dihitung setelah Anda memverifikasinya. Buka Verifikasi, tab Pembayaran. Status menjadi Lunas saat sisa tagihannya Rp 0.",
      },
      {
        q: "Pembeli ingin membatalkan pesanan. Apa yang harus dilakukan?",
        a: "Pembeli mengajukannya dari halaman pesanan. Pengajuannya masuk ke Verifikasi, tab Pembatalan. Jika disetujui dan pembeli sudah membayar, kembalikan dananya lewat transfer, lalu tekan \"Catat refund\" di pesanan itu.",
      },
      {
        q: "Bisa mengubah pesanan setelah PO ditutup?",
        a: "Bisa. Buka pesanannya, lalu tekan \"Ubah pesanan\". Jumlah barang tetap dibatasi kuota produk.",
      },
    ],
  },
  {
    id: "reseller",
    label: "Reseller",
    icon: "store",
    qa: [
      {
        q: "Bagaimana cara menjadikan pembeli sebagai reseller?",
        a: "Buka Reseller, tekan \"+ Tambah reseller\", lalu isi email akun Buyer-nya. Pembeli juga bisa mengajukan sendiri dari halaman toko Anda. Pengajuannya masuk ke tab Pengajuan untuk Anda setujui atau tolak.",
      },
      {
        q: "Di mana mengisi harga reseller?",
        a: "Buka Reseller, tab Harga reseller, lalu pilih Batch PO. Isi harga per produk, atau pakai \"Isi sekaligus\" untuk memberi potongan yang sama ke semua produk. Harganya sama untuk semua reseller toko Anda.",
      },
      {
        q: "Apakah reseller juga mendapat promo?",
        a: "Promo dan harga reseller tidak digabung. Tiap produk otomatis memakai harga yang paling murah di antara keduanya.",
      },
      {
        q: "Apa yang terjadi pada pesanan lama jika reseller diakhiri?",
        a: "Pesanan yang sudah dibuat tetap memakai harga lama. Pesanan baru dan perubahan isi pesanan memakai harga normal.",
      },
    ],
  },
  {
    id: "verifikasi",
    label: "Verifikasi pembayaran",
    icon: "check-circle",
    qa: [
      {
        q: "Bagaimana cara memverifikasi transfer manual?",
        a: "Buka Verifikasi, tab Pembayaran, lalu tekan Tinjau. Cocokkan nominal dan buktinya dengan mutasi rekening Anda. Jika tidak cocok, pilih Tolak dan tulis alasannya. Pembeli melihat alasan itu dan bisa mengirim ulang.",
      },
      {
        q: "Apakah pembayaran QRIS perlu diverifikasi?",
        a: "QRIS dan Virtual Account otomatis tidak perlu diverifikasi dan tidak masuk antrean. Pembayaran lewat foto QRIS toko Anda sendiri termasuk transfer manual, jadi tetap perlu dicocokkan dengan buktinya.",
      },
      {
        q: "Saya salah memutuskan pembayaran. Bisa diubah?",
        a: "Bisa untuk transfer manual. Buka detail pesanannya, lalu lihat bagian Pembayaran. Tekan \"Batalkan verifikasi\" jika terlanjur diterima, atau Verifikasi jika terlanjur ditolak.",
      },
      {
        q: "Bagaimana pembayaran lewat Shopee dicatat?",
        a: "Sebagian harga dibayar pembeli di Shopee sesuai nominal yang Anda isi di Batch PO, sisanya ditagih di Serahin. Ini pembagian pembayaran, bukan potongan harga. Pembeli tidak mengunggah bukti dan Anda tidak perlu memverifikasinya di Serahin. Cocokkan pesanannya di Shopee Seller sebelum barang dikirim.",
      },
    ],
  },
  {
    id: "keuangan",
    label: "Rekening dan keuangan",
    icon: "wallet",
    qa: [
      {
        q: "Kenapa saya diminta menambah rekening?",
        a: "Rekening utama adalah tujuan transfer manual. Tanpa rekening, pembeli tidak tahu harus mentransfer ke mana. Tambahkan di menu Rekening.",
      },
      {
        q: "Apakah pembeli bisa membayar dengan QRIS saya sendiri?",
        a: "Bisa. Buka menu Rekening, tekan Ubah pada rekeningnya, lalu unggah foto kode QRIS. Pembeli yang memilih transfer manual bisa memindainya atau tetap menyalin nomor rekening, lalu mengunggah bukti untuk Anda verifikasi.",
      },
      {
        q: "Bagaimana laba dihitung?",
        a: "Laba bersih adalah penjualan dikurangi harga modal, refund, dan biaya lain yang Anda catat. Pesanan yang harga modalnya belum diisi belum ikut dihitung. Buka Keuangan untuk melihat Batch PO mana yang perlu dilengkapi. Setelah harga modal diisi, pesanan lama ikut dihitung otomatis.",
      },
      {
        q: "Di mana mencatat ongkir, kemasan, atau biaya lain?",
        a: "Buka Keuangan, tab \"Biaya & pemasukan\". Pilih Batch PO-nya supaya laba setiap Batch PO tetap akurat.",
      },
      {
        q: "Bagaimana mencatat pembayaran ke vendor?",
        a: "Buka Vendor, pilih vendornya, lalu isi \"Catat pembayaran\". Sisa utang ke vendor itu langsung berkurang.",
      },
    ],
  },
  {
    id: "broadcast-konten",
    label: "Broadcast dan FAQ",
    icon: "mail",
    qa: [
      {
        q: "Bagaimana mengabari banyak pembeli sekaligus?",
        a: "Buka Broadcast, lalu buat broadcast baru. Pilih penerimanya menurut Batch PO, produk, atau status pembayaran, tulis pesannya, dan periksa pratinjaunya. Pesan dikirim lewat email.",
      },
      {
        q: "Bagaimana mengatur chat dari pembeli?",
        a: "Buka Profil toko, bagian \"Chat dengan pembeli\". Anda bisa menyalakan atau mematikan Chat di Serahin dan Chat lewat WhatsApp satu per satu. Pesan di Serahin dibalas dari menu Chat. Tekan Nyalakan notifikasi di menu itu supaya pesan baru muncul walau Serahin ditutup.",
      },
      {
        q: "Di mana saya mengatur pertanyaan yang sering masuk?",
        a: "Buka FAQ, lalu tulis pertanyaan dan jawabannya. Isinya tampil di halaman Batch PO sesuai urutan yang Anda atur.",
      },
    ],
  },
  {
    id: "import-export",
    label: "Impor dan ekspor data",
    icon: "upload",
    qa: [
      {
        q: "Bisa memindahkan pesanan lama dari Excel?",
        a: "Bisa. Buka Impor data. Pilih \"Pesanan\" jika Batch PO-nya sudah ada, atau \"Batch PO dan pesanannya\" jika belum. Unduh templatenya, isi, lalu unggah. Isinya ditampilkan dulu untuk diperiksa sebelum disimpan.",
      },
      {
        q: "Bagaimana mengunduh laporan?",
        a: "Buka Ekspor data. Pilih jenis data, Batch PO, dan rentang tanggalnya, lalu unduh. Tersedia data pesanan, kontak pembeli, dan keuangan.",
      },
    ],
  },
  {
    id: "untuk-buyer",
    label: "Pertanyaan dari pembeli",
    icon: "cart",
    qa: [
      {
        q: "Apakah pembeli harus punya akun?",
        a: "Ya. Pembeli bisa melihat dan memilih produk tanpa akun, tetapi perlu masuk atau mendaftar sebelum mengirim pesanan. Pilihannya tetap tersimpan setelah masuk.",
      },
      {
        q: "Bagaimana pembeli membayar DP dan pelunasan?",
        a: "Dari menu Pesanan, pembeli membuka pesanannya lalu menekan tombol bayar. QRIS dan Virtual Account langsung terkonfirmasi. Transfer manual perlu bukti, lalu menunggu verifikasi Anda.",
      },
      {
        q: "Di mana pembeli melihat perkembangan pesanan?",
        a: "Di menu Pesanan. Tahap pesanan, sisa tagihan, kabar timeline, dan nomor resi berubah mengikuti data yang Anda isi.",
      },
      {
        q: "Kapan pembeli bisa memberi ulasan?",
        a: "Setelah pesanannya Selesai, formulir ulasan muncul di halaman pesanan itu. Ulasan tampil di toko setelah ditinjau Admin Serahin.",
      },
      {
        q: "Kenapa pembeli tidak bisa memesan produk tertentu?",
        a: "Biasanya kuotanya sudah habis atau PO-nya sudah ditutup. Periksa tab Produk di Batch PO itu.",
      },
    ],
  },
];
