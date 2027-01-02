"use client";

import { HeaderIconLink } from "@/components/HeaderIconLink";
import { PageIcon } from "@/components/page";
import { chatHome } from "@/lib/chat";
import { useChat } from "./ChatProvider";

/** Ikon chat di kepala halaman Buyer dan Seller, dengan jumlah pesan yang belum dibaca. */
export function ChatLink() {
  const { side, unread } = useChat();
  if (!side) return null;
  return <HeaderIconLink href={chatHome(side)} label="Chat" count={unread} unit="pesan belum dibaca"><PageIcon name="chat" /></HeaderIconLink>;
}
