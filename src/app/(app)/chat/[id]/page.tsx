import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/ChatThread";
import { api, ApiError } from "@/lib/api";
import type { ChatThreadData } from "@/lib/chat";

export default async function SellerChatThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const thread = await api.get<ChatThreadData>(`/chat/threads/${encodeURIComponent(id)}`).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return <ChatThread key={id} side="SELLER" initial={thread} />;
}
