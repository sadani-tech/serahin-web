import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ChatFrame } from "@/components/chat/ChatFrame";
import { api } from "@/lib/api";
import type { ChatList } from "@/lib/chat";

export const metadata: Metadata = { title: "Chat" };

export default async function BuyerChatLayout({ children }: { children: ReactNode }) {
  const initial = await api.get<ChatList>("/chat/threads");
  return <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8"><ChatFrame side="BUYER" initial={initial}>{children}</ChatFrame></main>;
}
