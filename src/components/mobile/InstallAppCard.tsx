"use client";

import { promptInstall, useInstallMode } from "./install-prompt";

/** Ajakan memasang Serahin di layar utama HP. Tidak tampil di desktop dan
 * tidak tampil bila Serahin sudah dibuka sebagai aplikasi. */
export function InstallAppCard() {
  const mode = useInstallMode();
  if (mode === "hidden") return null;
  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm lg:hidden" aria-labelledby="install-app-title">
      <h2 id="install-app-title" className="text-lg font-extrabold text-sand-900">Pasang Serahin di HP</h2>
      <p className="mt-1 text-sm leading-6 text-sand-500">Buka pesanan langsung dari layar utama, tanpa mengetik alamat situs.</p>
      {mode === "prompt" ? (
        <button type="button" onClick={() => void promptInstall()} className="mt-4 min-h-11 w-full rounded-full bg-brand-600 px-4 text-sm font-extrabold text-white">
          Pasang sekarang
        </button>
      ) : (
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-sand-700">
          {mode === "ios" ? (
            <>
              <li>Buka halaman ini di Safari, lalu ketuk ikon <strong>Bagikan</strong>.</li>
              <li>Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.</li>
            </>
          ) : (
            <>
              <li>Ketuk menu titik tiga di browser.</li>
              <li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
            </>
          )}
        </ol>
      )}
    </section>
  );
}
