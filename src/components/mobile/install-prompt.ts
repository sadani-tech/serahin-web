"use client";

import { useSyncExternalStore } from "react";

/** Event Chrome/Android untuk memasang PWA — belum ada di lib.dom. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: BeforeInstallPromptEvent | null = null;
let listening = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Event hanya dikirim sekali per pemuatan halaman, sering kali sebelum Buyer
 * membuka halaman Akun. Karena itu ditangkap sejak navigasi bawah terpasang. */
export function listenForInstallPrompt() {
  if (listening) return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}

function subscribe(listener: () => void) {
  listenForInstallPrompt();
  const standalone = window.matchMedia("(display-mode: standalone)");
  listeners.add(listener);
  standalone.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    standalone.removeEventListener("change", listener);
  };
}

export type InstallMode = "hidden" | "prompt" | "ios" | "manual";

function snapshot(): InstallMode {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return "hidden";
  if (deferred) return "prompt";
  // iPadOS menyamar sebagai Mac, dibedakan lewat jumlah titik sentuh.
  if (/iphone|ipad|ipod/i.test(nav.userAgent) || (/macintosh/i.test(nav.userAgent) && nav.maxTouchPoints > 1)) return "ios";
  return "manual";
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, snapshot, () => "hidden");
}

export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  // Satu event hanya boleh dipakai sekali; setelahnya tampilkan petunjuk manual.
  deferred = null;
  await event.prompt();
  await event.userChoice;
  emit();
}
