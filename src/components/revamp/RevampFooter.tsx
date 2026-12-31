import Link from "next/link";
import { Icon } from "./IconSprite";

/** Footer bersama halaman revamp: brand, kolom navigasi, kontak. */
export function RevampFooter() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <img src="/revamp/serahin-logo.webp" alt="Serahin" width={244} height={56} loading="lazy" />
          <p>Kelola pre-order dari Batch PO dibuka sampai barang diterima.</p>
        </div>
      </div>

      <div className="footer__cols">
        <nav aria-labelledby="f-menu"><h2 className="footer__h" id="f-menu">Menu</h2><ul><li><Link href="/#kenapa">Kenapa Serahin</Link></li><li><Link href="/#fitur">Fitur</Link></li><li><Link href="/#cara-kerja">Cara kerja</Link></li><li><Link href="/#testimonial">Testimoni</Link></li><li><Link href="/#faq">FAQ</Link></li></ul></nav>
        <nav aria-labelledby="f-seller"><h2 className="footer__h" id="f-seller">Untuk Seller</h2><ul><li><Link href="/seller/login">Masuk sebagai Seller</Link></li><li><Link href="/seller">Ajukan toko</Link></li></ul></nav>
        <nav aria-labelledby="f-buyer"><h2 className="footer__h" id="f-buyer">Untuk Buyer</h2><ul><li><Link href="/catalog">Belanja pre-order</Link></li><li><Link href="/store">Daftar toko</Link></li><li><Link href="/account/login">Masuk sebagai Buyer</Link></li><li><Link href="/contact">Bantuan</Link></li></ul></nav>
        <nav aria-labelledby="f-legal"><h2 className="footer__h" id="f-legal">Legalitas</h2><ul><li><Link href="/privacy">Kebijakan Privasi</Link></li><li><Link href="/terms">Syarat &amp; Ketentuan</Link></li><li><Link href="/refund-policy">Kebijakan Refund</Link></li></ul></nav>
        <div><h2 className="footer__h">Kontak</h2>
          <address><ul>
            <li><a href="tel:+6285111510038" className="footer__contact"><Icon name="phone" />(+62) 851 1151 0038</a></li>
            <li><a href="mailto:sadanitech@gmail.com" className="footer__contact"><Icon name="mail" />sadanitech@gmail.com</a></li>
          </ul></address>
        </div>
      </div>
      <p className="footer__copy">© {new Date().getFullYear()} Serahin. Dibuat dengan hati di Indonesia.</p>
    </footer>
  );
}
