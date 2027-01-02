import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ChatFrame } from "@/components/chat/ChatFrame";
import { api } from "@/lib/api";
import type { ChatList } from "@/lib/chat";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Chat" };

export default async function SellerChatLayout({ children }: { children: ReactNode }) {
  if ((await getSession())?.role !== "SELLER") redirect("/dashboard");
  const initial = await api.get<ChatList>("/chat/threads");
  return <ChatFrame side="SELLER" initial={initial}>{children}</ChatFrame>;
}
