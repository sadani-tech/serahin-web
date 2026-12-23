"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Status yang dipilih digeser ke tengah; di HP tab seperti "Batal" berada di
 * luar layar sehingga Buyer tidak tahu filter mana yang sedang aktif. */
export function StatusScroller({ activeKey, className, children }: { activeKey: string; className: string; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const container = root.current;
    const active = container?.querySelector<HTMLElement>("[aria-current]");
    if (!container || !active) return;
    const offset = active.getBoundingClientRect().left - container.getBoundingClientRect().left;
    container.scrollLeft += offset - (container.clientWidth - active.clientWidth) / 2;
  }, [activeKey]);
  return <section ref={root} aria-label="Status pesanan" className={className}>{children}</section>;
}
