"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/landing/icons";
import { Notice, PageIcon } from "@/components/page";
import { ProductThumb } from "@/components/ProductThumb";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { CHAT_MESSAGE_MAX, chatApi, chatDay, chatHome, chatTime, contextHref, whatsappHref, type ChatMessage, type ChatMessageContext, type ChatSide, type ChatThreadData } from "@/lib/chat";
import { ChatAvatar } from "./ChatAvatar";
import { useChat } from "./ChatProvider";

/** Pesan yang belum diterima server. */
type Outgoing = ChatMessage & { failed: boolean };

/** Gabungkan tanpa duplikat, terlama lebih dulu. */
function merge(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map([...current, ...incoming].map((message) => [message.id, message]));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function ChatThread({ side, initial }: { side: ChatSide; initial: ChatThreadData }) {
  const { key, peer, storeSlug } = initial;
  const [messages, setMessages] = useState(initial.messages);
  const [outbox, setOutbox] = useState<Outgoing[]>([]);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [peerReadAt, setPeerReadAt] = useState(initial.peerReadAt);
  const [closedReason, setClosedReason] = useState(initial.closedReason);
  const [context, setContext] = useState(initial.draftContext);
  const [text, setText] = useState("");
  const { subscribe, setOpenThread, setUnread } = useChat();
  const toast = useToast();
  const frame = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const sending = useRef<Promise<unknown>>(Promise.resolve());
  const path = `threads/${encodeURIComponent(key)}`;

  const markRead = useCallback(() => {
    if (document.hidden) return;
    chatApi<{ unread: number }>(`${path}/read`, { method: "POST" }).then((result) => setUnread(result.unread)).catch(() => undefined);
  }, [path, setUnread]);

  useEffect(() => {
    setOpenThread(key);
    markRead();
    document.addEventListener("visibilitychange", markRead);
    const unsubscribe = subscribe((event) => {
      if (event.type === "sync") {
        chatApi<ChatThreadData>(path).then((fresh) => {
          setMessages((current) => merge(current, fresh.messages));
          setPeerReadAt(fresh.peerReadAt);
          setClosedReason(fresh.closedReason);
          markRead();
        }).catch(() => undefined);
      } else if (event.key !== key) return;
      else if (event.type === "read") setPeerReadAt(event.at);
      else if (event.type === "message") {
        setMessages((current) => merge(current, [event.message]));
        setOutbox((current) => current.filter((item) => item.id !== event.message.id));
        if (event.message.sender !== side) markRead();
      }
    });
    return () => {
      setOpenThread(null);
      unsubscribe();
      document.removeEventListener("visibilitychange", markRead);
    };
  }, [key, path, side, subscribe, setOpenThread, markRead]);

  // Di HP, percakapan memenuhi layar dan menyusut saat papan ketik terbuka.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () => {
      frame.current?.style.setProperty("--chat-h", `${viewport.height}px`);
      frame.current?.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);

  const deliver = useCallback((message: Outgoing) => {
    // Berurutan, supaya dua pesan cepat tidak tertukar.
    sending.current = sending.current.then(async () => {
      try {
        const saved = await chatApi<ChatMessage>(`${path}/messages`, {
          method: "POST",
          body: { id: message.id, text: message.text, ...(message.context ? { context: { type: message.context.type, ref: message.context.ref } } : {}) },
        });
        setMessages((current) => merge(current, [saved]));
        setOutbox((current) => current.filter((item) => item.id !== message.id));
      } catch (error) {
        setOutbox((current) => current.map((item) => (item.id === message.id ? { ...item, failed: true } : item)));
        toast.error(error instanceof Error ? error.message : "Pesan belum terkirim. Coba lagi.");
      }
    });
  }, [path, toast]);

  function send() {
    const value = text.trim();
    if (!value) return;
    const message: Outgoing = { id: crypto.randomUUID(), sender: side, text: value, createdAt: new Date().toISOString(), context, failed: false };
    setOutbox((current) => [...current, message]);
    setText("");
    setContext(null);
    scroller.current?.scrollTo({ top: 0 });
    input.current?.focus();
    deliver(message);
  }

  function retry(message: Outgoing) {
    setOutbox((current) => current.map((item) => (item.id === message.id ? { ...item, failed: false } : item)));
    deliver(message);
  }

  /** Enter mengirim di komputer; di HP tombol Enter tetap menambah baris. */
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    send();
  }

  async function loadOlder() {
    setLoadingOlder(true);
    try {
      const older = await chatApi<ChatThreadData>(`${path}?before=${messages[0].id}`);
      setMessages((current) => merge(older.messages, current));
      setHasMore(older.hasMore);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pesan sebelumnya belum bisa dimuat.");
    } finally {
      setLoadingOlder(false);
    }
  }

  const lastMine = messages.findLast((message) => message.sender === side);
  const empty = messages.length === 0 && outbox.length === 0;

  return (
    <section ref={frame} aria-label={`Percakapan dengan ${peer.name}`} className="chat-thread flex min-h-0 min-w-0 flex-col bg-cream-soft">
      <header className="flex items-center gap-3 border-b border-sand-200 bg-white px-3 py-2.5 sm:px-4">
        <Link href={chatHome(side)} aria-label="Kembali ke daftar chat" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sand-600 hover:bg-sand-100 lg:hidden"><PageIcon name="back" /></Link>
        <ChatAvatar peer={peer} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-extrabold text-sand-900">{peer.name}</h2>
          {side === "BUYER" && <Link href={`/store/${storeSlug}`} className="text-sm font-bold text-brand-700 hover:underline">Lihat toko</Link>}
        </div>
        {initial.whatsapp && (
          <a href={whatsappHref(initial.whatsapp, `Halo ${peer.name}, saya menghubungi dari Serahin.`)} target="_blank" rel="noopener noreferrer" aria-label={`Chat ${peer.name} lewat WhatsApp`} title="Chat lewat WhatsApp" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100"><Icon name="whatsapp" className="h-5 w-5" /></a>
        )}
      </header>

      {/* Urutan terbalik: posisi gulir menempel di pesan terbaru, dan memuat pesan lama tidak menggeser layar. */}
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
        <div role="log" aria-label="Isi percakapan" className={empty ? "my-auto" : "mb-auto w-full"}>
          {hasMore && <div className="mb-3 text-center"><Button type="button" variant="secondary" loading={loadingOlder} onClick={() => void loadOlder()}>Lihat pesan sebelumnya</Button></div>}
          {empty && <p className="px-6 text-center text-sm leading-6 text-sand-500">Tulis pertanyaan Anda ke {peer.name}. Anda diberi tahu begitu toko membalas.</p>}
          <ol className="space-y-2">
            {messages.map((message, index) => {
              const day = chatDay(message.createdAt);
              return (
                <Fragment key={message.id}>
                  {(index === 0 || chatDay(messages[index - 1].createdAt) !== day) && <li suppressHydrationWarning className="py-2 text-center text-xs font-bold text-sand-500">{day}</li>}
                  <Bubble message={message} mine={message.sender === side} href={message.context && contextHref(message.context, side, storeSlug)}>
                    {chatTime(message.createdAt)}
                    {message.id === lastMine?.id && ` · ${peerReadAt && peerReadAt >= message.createdAt ? "Dibaca" : "Terkirim"}`}
                  </Bubble>
                </Fragment>
              );
            })}
            {outbox.map((message) => (
              <Bubble key={message.id} message={message} mine href={null}>
                {message.failed ? <button type="button" onClick={() => retry(message)} className="min-h-8 font-bold text-rose-700 hover:underline">Gagal terkirim. Kirim ulang</button> : "Mengirim…"}
              </Bubble>
            ))}
          </ol>
        </div>
      </div>

      <footer className="border-t border-sand-200 bg-white px-3 pt-3 sm:px-4" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {closedReason ? (
          <div className="space-y-2.5">
            <Notice tone="warn">{closedReason}{side === "BUYER" && initial.whatsapp && " Lanjutkan lewat WhatsApp."}</Notice>
            {side === "SELLER" && <Link href="/seller/profile#chat" className="inline-flex min-h-10 items-center text-sm font-bold text-brand-700 hover:underline">Nyalakan di Profil toko</Link>}
          </div>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); send(); }}>
            {context && (
              <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-sand-200 bg-sand-50 p-2">
                <ContextCard context={context} />
                <button type="button" onClick={() => setContext(null)} aria-label="Jangan sertakan" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand-500 hover:bg-sand-200">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={input}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={CHAT_MESSAGE_MAX}
                aria-label="Tulis pesan"
                placeholder="Tulis pesan…"
                className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none !rounded-[1.4rem] border border-sand-300 bg-white px-4 py-2.5 text-base leading-6 text-sand-900 placeholder:text-sand-400 sm:text-sm sm:leading-6"
              />
              <button type="submit" disabled={!text.trim()} aria-label="Kirim pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-sand-200 disabled:text-sand-500">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="M5 12h13M12.5 6 18.5 12l-6 6" /></svg>
              </button>
            </div>
          </form>
        )}
      </footer>
    </section>
  );
}

function Bubble({ message, mine, href, children }: { message: ChatMessage; mine: boolean; href: string | null; children: React.ReactNode }) {
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div className={`max-w-[85%] overflow-hidden rounded-2xl text-sm leading-6 sm:max-w-[75%] ${mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md border border-sand-200 bg-white text-sand-900"}`}>
        {message.context && (
          <div className="m-1.5 rounded-xl bg-white p-1.5 text-sand-900 ring-1 ring-sand-200">
            {href ? <Link href={href} className="flex items-center hover:opacity-80"><ContextCard context={message.context} /></Link> : <ContextCard context={message.context} />}
          </div>
        )}
        <p className="whitespace-pre-wrap break-words px-3.5 py-2">{message.text}</p>
      </div>
      <div className="mt-0.5 px-1 text-[11px] leading-4 text-sand-500">{children}</div>
    </li>
  );
}

/** Produk atau pesanan yang ditanyakan. */
function ContextCard({ context }: { context: ChatMessageContext }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      {context.imageUrl
        ? <ProductThumb src={context.imageUrl} size={44} className="h-11 w-11 shrink-0 rounded-xl bg-sand-100 object-cover" />
        : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sand-100 text-sand-500"><PageIcon name={context.type === "ORDER" ? "bag" : "box"} /></span>}
      <span className="min-w-0 pr-1 text-left">
        <span className="block text-xs text-sand-500">{context.type === "ORDER" ? "Pesanan di" : "Produk"}</span>
        <span className="line-clamp-2 break-words text-sm font-bold leading-5">{context.title}</span>
      </span>
    </span>
  );
}
