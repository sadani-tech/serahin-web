"use client";

import { useEffect, useRef } from "react";

/** Geser baris tab supaya tab aktif terlihat saat halaman dibuka di HP. */
export function ActiveTabScroll({ active, children }: { active: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const tab = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.clientWidth) / 2;
  }, [active]);
  return <div ref={ref} className="relative -mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">{children}</div>;
}
