"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/page";
import { useToast } from "@/components/Toast";
import { Button, Card, EmptyState, LinkButton } from "@/components/ui";
import { chatApi, chatHome, chatListTime, type ChatEvent, type ChatList, type ChatSide } from "@/lib/chat";
import { ChatAvatar } from "./ChatAvatar";
import { ChatNotificationPrompt } from "./ChatNotificationPrompt";
import { useChat } from "./ChatProvider";

/** Daftar percakapan di kiri dan isinya di kanan. Di HP, keduanya tampil bergantian. */
export function ChatFrame({ side, initial, children }: { side: ChatSide; initial: ChatList; children: ReactNode }) {
  const openKey = useSelectedLayoutSegment();
  const open = openKey ? decodeURIComponent(openKey) : null;
  const [threads, setThreads] = useState(initial.threads);
  const [next, setNext] = useState(initial.next);
  const [loading, setLoading] = useState(false);
  const { subscribe } = useChat();
  const toast = useToast();
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);

  useEffect(() => subscribe((event: ChatEvent) => {
    if (event.type === "sync") {
      chatApi<ChatList>("threads").then((fresh) => {
        // Halaman berikutnya yang sudah dimuat tetap dipertahankan.
        setThreads((current) => [...fresh.threads, ...current.filter((item) => !fresh.threads.some((row) => row.key === item.key))]);
      }).catch(() => undefined);
    } else if (event.type === "unread") {
      setThreads((current) => current.map((item) => (item.key === event.key ? { ...item, unread: 0 } : item)));
    } else if (event.type === "message") {
      const mine = event.message.sender === side;
      const reading = openRef.current === event.key && !document.hidden;
      setThreads((current) => {
        const before = current.find((item) => item.key === event.key);
        return [
          { key: event.key, peer: event.peer, lastMessage: { text: event.message.text, mine, at: event.message.createdAt }, unread: mine || reading ? (before?.unread ?? 0) : (before?.unread ?? 0) + 1 },
          ...current.filter((item) => item.key !== event.key),
        ];
      });
    }
  }), [side, subscribe]);

  async function loadMore() {
    if (!next) return;
    setLoading(true);
    try {
      const page = await chatApi<ChatList>(`threads?cursor=${encodeURIComponent(next)}`);
      setThreads((current) => [...current, ...page.threads.filter((row) => !current.some((item) => item.key === row.key))]);
      setNext(page.next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Percakapan lain belum bisa dimuat.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Di HP, percakapan yang terbuka memenuhi layar; yang di belakangnya disembunyikan. */}
      <div className={`space-y-4 ${open ? "max-lg:hidden" : ""}`}>
        <PageHeader
          title="Chat"
          description={side === "BUYER" ? "Percakapan Anda dengan toko." : "Pertanyaan dari pembeli toko Anda."}
          actions={side === "SELLER" && <LinkButton href="/seller/profile#chat" variant="secondary">Atur jalur chat</LinkButton>}
        />
        <ChatNotificationPrompt side={side} />
      </div>
      <Card className="lg:grid lg:h-[calc(100dvh-15rem)] lg:min-h-[28rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
        <nav aria-label="Daftar percakapan" className={`min-h-0 overflow-y-auto border-sand-200 lg:border-r ${open ? "max-lg:hidden" : ""}`}>
          {threads.length === 0 ? (
            <EmptyState
              title="Belum ada percakapan"
              description={side === "BUYER" ? "Tekan Chat toko di halaman toko, produk, atau pesanan untuk mulai bertanya." : "Pembeli menghubungi Anda lewat tombol Chat toko di halaman toko, produk, dan pesanannya."}
              action={side === "BUYER" && <LinkButton href="/store" variant="secondary">Lihat toko</LinkButton>}
            />
          ) : (
            <ul className="divide-y divide-sand-100">
              {threads.map((item) => (
                <li key={item.key}>
                  <Link href={`${chatHome(side)}/${item.key}`} aria-current={item.key === open ? "page" : undefined} className={`flex items-center gap-3 px-4 py-3 transition ${item.key === open ? "bg-brand-50" : "hover:bg-sand-50"}`}>
                    <ChatAvatar peer={item.peer} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-extrabold text-sand-900">{item.peer.name}</span>
                        <time dateTime={item.lastMessage.at} suppressHydrationWarning className={`shrink-0 text-xs ${item.unread ? "font-bold text-accent-700" : "text-sand-500"}`}>{chatListTime(item.lastMessage.at)}</time>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${item.unread ? "font-bold text-sand-900" : "text-sand-500"}`}>{item.lastMessage.mine && "Anda: "}{item.lastMessage.text}</span>
                        {item.unread > 0 && <span className="min-w-5 shrink-0 rounded-full bg-accent-600 px-1.5 py-0.5 text-center text-[11px] font-extrabold leading-4 text-white"><span className="sr-only">Belum dibaca: </span>{item.unread > 99 ? "99+" : item.unread}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {next && <div className="p-3 text-center"><Button type="button" variant="secondary" loading={loading} onClick={() => void loadMore()}>Muat percakapan lain</Button></div>}
        </nav>
        {children}
      </Card>
    </div>
  );
}

/** Isi panel kanan di layar lebar sebelum ada percakapan yang dipilih. */
export function ChatUnselected() {
  return <p className="hidden place-items-center bg-cream-soft p-6 text-center text-sm text-sand-500 lg:grid">Pilih percakapan untuk membacanya.</p>;
}
