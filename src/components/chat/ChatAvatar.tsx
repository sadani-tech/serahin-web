"use client";

import { ProductThumb } from "@/components/ProductThumb";
import type { ChatPeer } from "@/lib/chat";

export function ChatAvatar({ peer }: { peer: ChatPeer }) {
  if (peer.imageUrl) return <ProductThumb src={peer.imageUrl} size={44} className="h-11 w-11 shrink-0 rounded-full bg-white object-cover ring-1 ring-sand-200" iconClassName="h-5 w-5" />;
  return <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-base font-extrabold text-brand-800">{peer.name.slice(0, 1).toUpperCase()}</span>;
}
