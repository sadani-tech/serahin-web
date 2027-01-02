"use client";

import { useSyncExternalStore } from "react";

// Mengingat alamat terakhir setiap daftar (halaman, filter, urutan) selama tab
// browser terbuka, supaya kembali dari halaman detail atau setelah menyimpan
// tidak melempar pengguna ke halaman 1.

const PREFIX = "daftar:";
const LATEST = "daftar-terakhir";

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function rememberList(pathname: string, search: URLSearchParams) {
  const query = search.toString();
  const tab = search.get("tab");
  try {
    sessionStorage.setItem(`${PREFIX}${pathname}${tab ? `?tab=${tab}` : ""}`, query ? `${pathname}?${query}` : pathname);
    sessionStorage.setItem(LATEST, query ? `${pathname}?${query}` : pathname);
  } catch {
    // Penyimpanan diblokir: daftar terbuka dari halaman 1 seperti biasa.
  }
}

const subscribe = () => () => {};

export type ListLink = { href: string; label: string };

/** Alamat terakhir daftar ini; `also` dipakai bila daftar itu yang terakhir dibuka. */
export function useListReturn(list: ListLink, also: ListLink[] = []): ListLink {
  const latest = useSyncExternalStore(subscribe, () => read(LATEST), () => null);
  const remembered = useSyncExternalStore(subscribe, () => read(PREFIX + list.href), () => null);
  const source = latest && also.find((other) => latest.split("?")[0] === other.href);
  if (source) return { href: latest, label: source.label };
  return { href: remembered ?? list.href, label: list.label };
}
