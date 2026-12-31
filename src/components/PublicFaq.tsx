import { getPublicFaq } from "@/lib/cms";

/**
 * Tampilan FAQ pada halaman publik (v1.6 3.3). Menggabungkan FAQ global dan
 * FAQ khusus Batch PO (bila campaignId diberikan).
 */
export async function PublicFaq({ campaignId }: { campaignId?: string }) {
  const cmsFaqs = await getPublicFaq(campaignId).catch(() => []);
  const staticFaqs = [
    { id: "static-cara-kerja", pertanyaan: "Bagaimana cara kerja Serahin?", jawaban: "Pilih produk dan jumlahnya, lalu masuk atau daftar untuk membayar. Setelah itu pembayaran, produksi, dan pengiriman bisa dipantau dari menu Pesanan." },
    { id: "static-po", pertanyaan: "Apa itu Batch PO?", jawaban: "Batch PO adalah periode pemesanan dengan batas waktu dan kuota. Barang mulai dibuat setelah Batch PO ditutup, sesuai perkiraan jadwal di halamannya." },
    { id: "static-account", pertanyaan: "Mengapa saya perlu membuat akun Buyer?", jawaban: "Agar semua pesanan, tagihan, dan statusnya terkumpul di satu tempat dan hanya bisa dibuka oleh Anda." },
    { id: "static-payment", pertanyaan: "Bagaimana pembayaran DP dan pelunasan dilakukan?", jawaban: "Tergantung Batch PO: ada yang memakai DP lalu pelunasan, ada yang langsung lunas. QRIS dan Virtual Account otomatis langsung tercatat. Transfer manual, termasuk scan QRIS milik toko, diperiksa dulu oleh Seller." },
    { id: "static-status", pertanyaan: "Di mana saya dapat melihat status pesanan?", jawaban: "Masuk ke akun Anda lalu buka menu Pesanan. Tagihan, status pembayaran, dan nomor resi ada di setiap pesanan." },
    { id: "static-quota", pertanyaan: "Apa arti tulisan “Sisa” pada produk?", jawaban: "Jumlah barang yang masih bisa dipesan di Batch PO itu. Angkanya berkurang saat ada pesanan lain dan diperiksa lagi saat Anda membayar." },
    { id: "static-multiple", pertanyaan: "Apakah saya bisa memesan dari beberapa Batch PO?", jawaban: "Bisa. Setiap Batch PO menjadi pesanan tersendiri, dan semuanya terlihat di menu Pesanan. Batch PO dari toko yang sama bisa dibayar sekaligus lewat keranjang." },
  ];
  const faqs = campaignId
    ? cmsFaqs
    : [...staticFaqs, ...cmsFaqs.filter((faq) => !staticFaqs.some((item) => item.pertanyaan.toLowerCase() === faq.pertanyaan.toLowerCase()))];
  if (faqs.length === 0) return null;

  return (
    <div className="divide-y divide-sand-100 rounded-2xl border border-sand-200 bg-white shadow-sm">
      {faqs.map((faq) => (
        <details key={faq.id} className="group px-4 sm:px-5">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-bold text-sand-900 [&::-webkit-details-marker]:hidden">
            {faq.pertanyaan}
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-sand-400 transition group-open:rotate-180" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
          </summary>
          <p className="whitespace-pre-wrap pb-4 text-sm leading-6 text-sand-600">{faq.jawaban}</p>
        </details>
      ))}
    </div>
  );
}
