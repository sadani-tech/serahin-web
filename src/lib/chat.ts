import type { UserRole } from "@/lib/types";

/** Jalur chat yang dinyalakan Seller. `whatsapp` berisi nomor siap pakai untuk wa.me. */
export type ChatChannels = { inApp: boolean; whatsapp: string | null };
export type ChatStore = { slug: string; businessName: string; chat: ChatChannels };

export type ChatSide = "BUYER" | "SELLER";
export type ChatPeer = { name: string; imageUrl: string | null };
export type ChatMessageContext = { type: "PRODUCT" | "ORDER"; ref: string; title: string; imageUrl: string | null };
export type ChatMessage = { id: string; sender: ChatSide; text: string; createdAt: string; context: ChatMessageContext | null };

export type ChatSummary = {
  /** Slug toko bagi Buyer, ID percakapan bagi Seller. */
  key: string;
  peer: ChatPeer;
  lastMessage: { text: string; mine: boolean; at: string };
  unread: number;
};
export type ChatList = { threads: ChatSummary[]; next: string | null };

export type ChatThreadData = {
  key: string;
  storeSlug: string;
  peer: ChatPeer;
  /** Alasan pesan baru tidak bisa dikirim; null bila terbuka. */
  closedReason: string | null;
  whatsapp: string | null;
  messages: ChatMessage[];
  hasMore: boolean;
  peerReadAt: string | null;
  draftContext: ChatMessageContext | null;
};

export type ChatEvent =
  | { type: "message"; key: string; peer: ChatPeer; message: ChatMessage; unread: number }
  | { type: "unread"; key: string; unread: number }
  | { type: "read"; key: string; at: string }
  /** Sambungan baru pulih: muat ulang supaya tidak ada pesan yang terlewat. */
  | { type: "sync" };

export const CHAT_MESSAGE_MAX = 2000;

export const chatSide = (role?: UserRole | null): ChatSide | null => (role === "BUYER" || role === "SELLER" ? role : null);
export const chatHome = (side: ChatSide) => (side === "BUYER" ? "/account/chat" : "/chat");
export const whatsappHref = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export function contextHref(context: ChatMessageContext, side: ChatSide, storeSlug: string): string {
  if (context.type === "PRODUCT") return `/store/${storeSlug}/produk/${context.ref}`;
  return side === "BUYER" ? `/account/orders/${context.ref}` : `/pesanan/${context.ref}`;
}

export class ChatError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Panggilan dari browser ke `/api/chat/*`. */
export async function chatApi<T>(path: string, init?: { method?: "POST"; body?: unknown }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/chat/${path}`, {
      method: init?.method,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ChatError("Tidak ada koneksi internet.", 0);
  }
  const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok || !data) throw new ChatError(data?.message ?? "Chat belum bisa dimuat. Coba lagi.", response.status);
  return data;
}

const WIB = "Asia/Jakarta";
const timeFormat = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: WIB });
const dayFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: WIB });
const shortDayFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: WIB });

export const chatTime = (value: string) => timeFormat.format(new Date(value));

/** "Hari ini", "Kemarin", atau "2 Januari 2027", menurut kalender WIB. */
export function chatDay(value: string): string {
  const day = dayFormat.format(new Date(value));
  if (day === dayFormat.format(new Date())) return "Hari ini";
  return day === dayFormat.format(new Date(Date.now() - 86_400_000)) ? "Kemarin" : day;
}

/** Waktu singkat untuk daftar percakapan. */
export function chatListTime(value: string): string {
  const day = chatDay(value);
  if (day === "Hari ini") return chatTime(value);
  return day === "Kemarin" ? day : shortDayFormat.format(new Date(value));
}
