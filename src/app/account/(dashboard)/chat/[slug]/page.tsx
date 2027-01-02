import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/ChatThread";
import { api, ApiError } from "@/lib/api";
import type { ChatThreadData } from "@/lib/chat";

/** Dibuka dari tombol Chat toko; `produk` atau `pesanan` dilampirkan ke pesan pertama. */
export default async function BuyerChatThreadPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ produk?: string; pesanan?: string }> }) {
  const [{ slug }, { produk, pesanan }] = await Promise.all([params, searchParams]);
  const thread = await api.get<ChatThreadData>(`/chat/threads/${encodeURIComponent(slug)}`, { product: produk, order: pesanan }).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  return <ChatThread key={`${slug} ${produk ?? pesanan ?? ""}`} side="BUYER" initial={thread} />;
}
