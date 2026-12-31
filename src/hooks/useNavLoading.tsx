"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Spinner } from "@/components/ui";

// Penanda "sedang memuat" untuk seluruh aplikasi, supaya setiap ketukan terasa
// ditanggapi.
//
//   1. Pindah halaman: klik <a> internal (semua <Link>) atau navigate().
//      Tautan yang ditekan diberi atribut data-pending; tombol dan nav
//      (SELF_SPINNING) memutar ikonnya sendiri, tautan lain memunculkan kartu
//      "Memuat…" yang tidak menghalangi layar. Garis progres di tepi atas
//      selalu tampil. Semuanya hilang saat halaman baru siap.
//   2. Aksi/API: dihitung dengan counter via startLoading()/stopLoading()
//      (dipakai useOverlayWhilePending / useApiTransition / SubmitButton) dan
//      menutup layar. Counter, bukan boolean, supaya beberapa aksi bersamaan
//      tidak saling mematikan.

type NavLoadingContextValue = {
  pending: boolean;
  startLoading: () => void;
  stopLoading: () => void;
  /** router.push() yang menampilkan penanda memuat sampai halaman tujuan siap. */
  navigate: (href: string, options?: { scroll?: boolean }) => void;
};

const NavLoadingContext = createContext<NavLoadingContextValue | null>(null);

// Jaring pengaman bila tujuan ternyata tidak mengubah alamat halaman.
const NAV_SAFETY_TIMEOUT_MS = 15000;

/** Tombol dan nav yang memutar ikonnya sendiri saat ditekan (lihat globals.css). */
const SELF_SPINNING = ".nav-spin, .btn, .pill, .cart__btn";

export function NavLoadingProvider({ children }: { children: ReactNode }) {
  // "own" = tautannya memutar ikon sendiri, "card" = tampilkan kartu Memuat.
  const [nav, setNav] = useState<"own" | "card" | null>(null);
  const [actionCount, setActionCount] = useState(0);
  const router = useRouter();
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressed = useRef<HTMLElement | null>(null);

  const startLoading = useCallback(() => setActionCount((c) => c + 1), []);
  const stopLoading = useCallback(
    () => setActionCount((c) => Math.max(0, c - 1)),
    [],
  );

  const endNav = useCallback(() => {
    if (navTimer.current) clearTimeout(navTimer.current);
    navTimer.current = null;
    pressed.current?.removeAttribute("data-pending");
    pressed.current = null;
    setNav(null);
  }, []);

  const beginNav = useCallback((link: HTMLElement | null) => {
    endNav();
    pressed.current = link;
    link?.setAttribute("data-pending", "");
    setNav(link?.matches(SELF_SPINNING) ? "own" : "card");
    navTimer.current = setTimeout(endNav, NAV_SAFETY_TIMEOUT_MS);
  }, [endNav]);

  const navigate = useCallback((href: string, options?: { scroll?: boolean }) => {
    const url = new URL(href, window.location.href);
    if (url.pathname + url.search !== window.location.pathname + window.location.search) beginNav(null);
    router.push(href, options);
  }, [beginNav, router]);

  // Deteksi klik navigasi internal (semua <Link>/<a> same-origin) secara global,
  // jadi tidak perlu wiring di tiap tautan.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href");
      if (!a || !href) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return; // eksternal
      // Unduhan (invoice, rekap) tidak mengganti halaman; ganti akun mengganti.
      if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/auth/")) return;
      // Halaman yang sama (atau hanya hash) → tidak ada loading.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      beginNav(a);
    }

    // Halaman yang dipulihkan browser (tombol Kembali) tidak lagi memuat.
    function onPageShow(e: PageTransitionEvent) {
      if (e.persisted) endNav();
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [beginNav, endNav]);

  useEffect(() => () => { if (navTimer.current) clearTimeout(navTimer.current); }, []);

  const pending = nav !== null || actionCount > 0;

  return (
    <NavLoadingContext.Provider value={{ pending, startLoading, stopLoading, navigate }}>
      {children}
      <Suspense fallback={null}><RouteWatcher onChange={endNav} /></Suspense>
      <NavigationBar show={nav !== null && actionCount === 0} card={nav === "card"} />
      <LoadingOverlay show={actionCount > 0} />
    </NavLoadingContext.Provider>
  );
}

/** Route baru sudah tampil → hentikan penanda navigasi. */
function RouteWatcher({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    const timer = window.setTimeout(onChange, 0);
    return () => window.clearTimeout(timer);
  }, [onChange, pathname, searchParams]);
  return null;
}

export function useNavLoading(): NavLoadingContextValue {
  const ctx = useContext(NavLoadingContext);
  if (!ctx) {
    // Aman dipakai di luar provider (mis. saat testing) tanpa error.
    return { pending: false, startLoading: () => {}, stopLoading: () => {}, navigate: (href) => window.location.assign(href) };
  }
  return ctx;
}

/**
 * Tampilkan overlay loading global selama `pending` bernilai true.
 * Dipakai oleh form yang sudah punya state pending sendiri (useActionState /
 * useTransition). Increment saat pending, decrement saat selesai/unmount.
 */
export function useOverlayWhilePending(pending: boolean) {
  const { startLoading, stopLoading } = useNavLoading();
  useEffect(() => {
    if (!pending) return;
    startLoading();
    return () => stopLoading();
  }, [pending, startLoading, stopLoading]);
}

/**
 * Bungkus aksi onClick yang memanggil server action / API supaya menampilkan
 * overlay loading global + memberi flag `pending` untuk menonaktifkan tombol.
 *
 *   const { pending, run } = useApiTransition();
 *   <button disabled={pending} onClick={() => run(() => someAction(id))}>…
 *
 * Overlay dikendalikan lewat efek pada `pending` (bukan di dalam transition)
 * agar update-nya urgent dan overlay benar-benar tampil.
 */
export function useApiTransition() {
  const [pending, startTransition] = useTransition();
  useOverlayWhilePending(pending);

  const run = useCallback((fn: () => unknown | Promise<unknown>) => {
    startTransition(async () => {
      await fn();
    });
  }, []);

  return { pending, run };
}

function NavigationBar({ show, card }: { show: boolean; card: boolean }) {
  return (
    <div role="status" aria-hidden={!show} className={`pointer-events-none fixed inset-0 z-[140] transition-opacity duration-150 ${show ? "opacity-100" : "opacity-0"}`}>
      <div className="h-1 overflow-hidden"><div className={`h-full w-2/5 rounded-full bg-accent-500 ${show ? "nav-progress" : ""}`} /></div>
      {show && card && <div className="nav-card absolute inset-0 flex items-center justify-center"><LoadingCard /></div>}
      {show && !card && <span className="sr-only">Memuat halaman</span>}
    </div>
  );
}

function LoadingOverlay({ show }: { show: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!show}
      className={`fixed inset-0 z-[140] flex items-center justify-center bg-sand-900/20 backdrop-blur-[1px] transition-opacity duration-200 ${
        show ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <LoadingCard />
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-xl ring-1 ring-sand-200">
      <Spinner className="h-7 w-7 text-brand-600" />
      <span className="text-sm font-medium text-sand-600">Memuat…</span>
    </div>
  );
}
