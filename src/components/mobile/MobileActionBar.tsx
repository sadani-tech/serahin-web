"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Props = {
  label: string;
  value: string;
  action: string;
} & (
  | { href: string; targetId?: never }
  /** Tombol menggulir ke elemen ini; bilah bersembunyi setelah
   * elemen itu mencapai paruh atas layar, bukan saat baru mengintip di bawah. */
  | { targetId: string; href?: never }
);

/** Bilah aksi utama di tepi bawah layar HP (di atas navigasi Buyer). */
export function MobileActionBar({ label, value, action, href, targetId }: Props) {
  const [targetVisible, setTargetVisible] = useState(false);

  useEffect(() => {
    const target = targetId ? document.getElementById(targetId) : null;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setTargetVisible(entry.isIntersecting), { rootMargin: "0px 0px -45% 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  return (
    <div className="mobile-action-bar" inert={targetVisible} data-hidden={targetVisible ? "" : undefined}>
      <p className="mobile-action-bar__info">
        <span>{label}</span>
        <strong>{value}</strong>
      </p>
      {href ? (
        <Link href={href} className="mobile-action-bar__btn">{action}</Link>
      ) : (
        <button type="button" className="mobile-action-bar__btn" onClick={() => targetId && document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          {action}
        </button>
      )}
    </div>
  );
}
