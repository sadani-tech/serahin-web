import type { Metadata, Viewport } from "next";
import { Nunito, Kulim_Park } from "next/font/google";
import "./globals.css";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { publicSite } from "@/lib/public-site";
import { getSession } from "@/lib/session";
import { CartProvider } from "@/components/CartProvider";
import { ChatProvider } from "@/components/chat/ChatProvider";
import { ToastProvider } from "@/components/Toast";
import { BuyerBottomNav } from "@/components/mobile/BuyerBottomNav";
import { NavLoadingProvider } from "@/hooks/useNavLoading";
import { PUBLIC_API_URL } from "@/lib/api";
import { chatSide } from "@/lib/chat";

// Nunito — sans-serif membulat yang senada dengan lambang Serahin.
// Di-host sendiri saat build oleh next/font, jadi tidak ada request ke
// Google saat runtime.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

// Kulim Park — font heading desain revamp (landing, katalog, produk, auth,
// pengajuan Seller). Nunito tetap dipakai untuk body & seluruh dashboard.
const kulimPark = Kulim_Park({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-kulim-park",
  display: "swap",
});

const description =
  "Serahin membantu Seller mengelola Batch PO dan Buyer berbelanja, membayar, serta memantau pesanan dalam satu tempat.";

export const metadata: Metadata = {
  metadataBase: new URL(publicSite.url),
  title: {
    default: "Serahin — Pre-Order Lebih Rapi",
    template: "%s — Serahin",
  },
  description,
  applicationName: "Serahin",
  authors: [{ name: publicSite.legalName }],
  // Meta tag iOS untuk "Add to Home Screen" (v2.3.9 §/panduan/aplikasi) —
  // Safari tidak baca manifest.webmanifest, butuh meta tag Apple sendiri.
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Serahin",
  },
  // Default preview link (di-override per halaman bila perlu). Gambar OG/twitter
  // diambil otomatis dari `src/app/opengraph-image.tsx` & `twitter-image.tsx`.
  openGraph: {
    type: "website",
    siteName: "Serahin",
    locale: "id_ID",
    url: publicSite.url,
    title: "Serahin — Pre-Order Lebih Rapi",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Serahin — Pre-Order Lebih Rapi",
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#3D7940",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const side = chatSide(session?.role);
  return (
    <html
      lang="id"
      className={`${nunito.variable} ${kulimPark.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-sand-50 text-sand-900">
        <ToastProvider>
          <ConfirmProvider>
            <CartProvider authenticated={session?.role === "BUYER"}>
              <NavLoadingProvider>
                <ChatProvider side={side} account={side && session ? `${side}:${session.id}` : null} streamUrl={`${PUBLIC_API_URL}/chat/stream`}>
                  {children}
                  <BuyerBottomNav role={session?.role} />
                </ChatProvider>
              </NavLoadingProvider>
            </CartProvider>
          </ConfirmProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
