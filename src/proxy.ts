import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const configuredSecret = process.env.JWT_SECRET?.trim() ?? "";
if (process.env.NODE_ENV === "production" && (configuredSecret.length < 32 || ["change-me", "dev-secret", "secret"].includes(configuredSecret))) {
  throw new Error("JWT_SECRET production wajib unik dan minimal 32 karakter.");
}
const secret = new TextEncoder().encode(configuredSecret || "dev-secret");

async function sessionRole(token: string | undefined): Promise<"ADMIN" | "BUYER" | "SELLER" | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.role === "BUYER" || payload.role === "SELLER" || payload.role === "ADMIN"
      ? payload.role
      : null;
  } catch {
    return null;
  }
}

/** Bagian pertama alamat yang memang ada tetapi butuh masuk. Setiap folder baru
 * di `app/(app)` harus ditambahkan di sini; alamat lain dianggap tidak ada (404). */
const PRIVATE_SEGMENTS = new Set([
  "account", "api", "broadcast", "chat", "dashboard", "data-privacy", "export", "import", "kampanye", "keuangan", "konten",
  "kritik-saran", "panduan", "payments", "pembeli", "penjual", "pesanan", "pre-orders", "produk", "rekening", "reseller",
  "seller", "vendor", "verifikasi",
]);

// Next 16: konvensi "middleware" diganti "proxy" (fungsi boleh default/named).
export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLoginPage = pathname === "/login";
  const isBuyerAuthPage =
    pathname === "/account/login" ||
    pathname === "/account/register" ||
    pathname === "/account/activate" ||
    pathname === "/account/forgot-password" ||
    pathname === "/account/reset-password";

  // Portal (v1.1), formulir PO publik (v1.2) & halaman statis CMS (v1.6) publik.
  const isPublic =
    pathname === "/" ||
    isLoginPage ||
    isBuyerAuthPage ||
    pathname.startsWith("/portal") ||
    pathname.startsWith("/po/") ||
    pathname.startsWith("/halaman/") ||
    pathname.startsWith("/payment/return") ||
    pathname === "/store" ||
    pathname.startsWith("/store/") ||
    pathname.startsWith("/katalog/") ||
    pathname === "/katalog" ||
    pathname === "/catalog" ||
    pathname.startsWith("/catalog/") ||
    pathname === "/arsip" ||
    pathname === "/cart" ||
    pathname === "/seller" ||
    pathname === "/seller/login" ||
    pathname === "/seller/activate" ||
    pathname === "/seller/forgot-password" ||
    pathname === "/seller/reset-password" ||
    pathname === "/about" ||
    pathname === "/contact" ||
    pathname === "/terms" ||
    pathname === "/refund-policy" ||
    pathname === "/privacy" ||
    pathname === "/data-deletion" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml";

  // v2.3.9: /s/:slug → /store/:slug (nama rute lebih jelas) — redirect
  // permanen supaya tautan lama yang sudah dibagikan tetap jalan.
  if (pathname.startsWith("/s/")) {
    return NextResponse.redirect(new URL(`/store/${pathname.slice(3)}${req.nextUrl.search}`, req.nextUrl.origin), 308);
  }

  if (!isPublic && !PRIVATE_SEGMENTS.has(pathname.split("/")[1])) return NextResponse.next();

  const role = await sessionRole(req.cookies.get("token")?.value);
  const loggedIn = role !== null;

  if (!loggedIn && !isPublic) {
    const url = new URL(pathname.startsWith("/account") ? "/account/login" : "/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
  // Dibuka dari ikon aplikasi (manifest start_url): langsung ke dashboard.
  const isAppLaunch = pathname === "/" && req.nextUrl.searchParams.get("source") === "pwa";
  if (loggedIn && (isLoginPage || isAppLaunch)) {
    return NextResponse.redirect(new URL(role === "BUYER" ? "/account" : role === "SELLER" ? "/seller/dashboard" : "/dashboard", req.nextUrl.origin));
  }
  if (role === "BUYER" && isBuyerAuthPage) {
    return NextResponse.redirect(new URL("/account", req.nextUrl.origin));
  }
  if (role === "BUYER" && !isPublic && !pathname.startsWith("/account")) return NextResponse.redirect(new URL("/account", req.nextUrl.origin));
  if (role === "SELLER" && pathname.startsWith("/account")) return NextResponse.redirect(new URL("/seller/dashboard", req.nextUrl.origin));
  if (role === "SELLER" && (pathname.startsWith("/data-privacy") || (pathname.startsWith("/konten") && !pathname.startsWith("/konten/faq")))) return NextResponse.redirect(new URL("/seller/dashboard", req.nextUrl.origin));
  if (role === "SELLER" && pathname.startsWith("/penjual")) return NextResponse.redirect(new URL("/seller/dashboard", req.nextUrl.origin));
  if (role === "ADMIN" && pathname.startsWith("/account") && !isBuyerAuthPage) return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  return NextResponse.next();
}

export const config = {
  // Jangan jalankan proxy untuk aset statis & file metadata (ikon, OG image,
  // manifest, robots/sitemap). Kalau ikut dicegat, request `/brand/*` dsb.
  // dari pengunjung anonim ke-redirect ke `/login` sehingga favicon dan
  // preview link sosial gagal dimuat.
  matcher: [
    "/((?!api/auth|api/cart|api/chat|api/payment-methods|api/catalog|api/checkout-groups|_next/static|_next/image|brand/|revamp/|testimonials/|favicon.ico|icon.svg|icon.png|apple-icon.png|apple-touch-icon|opengraph-image|twitter-image|manifest.webmanifest|robots.txt|sitemap.xml|sw.js|uploads).*)",
  ],
};
