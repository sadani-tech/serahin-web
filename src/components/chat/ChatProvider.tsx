"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/components/Toast";
import { useNavLoading } from "@/hooks/useNavLoading";
import { chatApi, ChatError, chatHome, type ChatEvent, type ChatSide } from "@/lib/chat";
import { pushPermission, registerPush } from "@/lib/push";

/** Server mengirim denyut tiap 25 detik; lebih lama dari ini berarti sambungannya putus diam-diam. */
const SILENT_MS = 60_000;
/** Jarak pengecekan berkala selama aliran pesan tidak tersambung. */
const POLL_MS = 20_000;
/** Tab yang ditinggal selama ini melepas sambungannya; browser membatasi jumlah sambungan per server. */
const HIDDEN_MS = 5 * 60_000;

type Listener = (event: ChatEvent) => void;
type ChatContextValue = {
  side: ChatSide | null;
  /** Pemilik sesi; dipakai untuk mendaftarkan notifikasi perangkat. */
  account: string | null;
  unread: number;
  setUnread: (count: number) => void;
  subscribe: (listener: Listener) => () => void;
  /** Percakapan yang sedang terbuka di layar tidak perlu memunculkan pop-up. */
  setOpenThread: (key: string | null) => void;
};

const ChatContext = createContext<ChatContextValue | null>(null);

/**
 * Sambungan chat untuk seluruh halaman: satu aliran pesan (SSE) langsung ke
 * backend, angka belum dibaca, dan pop-up pesan baru. Bila alirannya terputus,
 * halaman mengecek berkala sampai tersambung lagi.
 */
export function ChatProvider({ side, account, streamUrl, children }: { side: ChatSide | null; account: string | null; streamUrl: string; children: ReactNode }) {
  const [unread, setUnread] = useState(0);
  const listeners = useRef(new Set<Listener>());
  const openThread = useRef<string | null>(null);
  const toast = useToast();
  const { navigate } = useNavLoading();

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => { listeners.current.delete(listener); };
  }, []);
  const setOpenThread = useCallback((key: string | null) => {
    openThread.current = key;
    if (key) toast.clear(`chat ${key}`);
  }, [toast]);

  useEffect(() => {
    if (!side) return;
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let leave: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let lastSeen = 0;
    let stopped = false;
    let pageTitle: string | null = null;
    const emit = (event: ChatEvent) => listeners.current.forEach((listener) => listener(event));

    function receive(event: ChatEvent | { type: "ready"; unread: number } | { type: "ping" }) {
      if (event.type === "ping") return;
      if (event.type === "ready") {
        setUnread(event.unread);
        emit({ type: "sync" });
        return;
      }
      if (event.type === "message" && event.message.sender !== side) {
        const reading = openThread.current === event.key && !document.hidden;
        if (!reading) {
          setUnread(event.unread);
          toast.info(event.message.text, { title: event.peer.name, tag: `chat ${event.key}`, action: { label: "Buka chat", href: `${chatHome(side!)}/${event.key}` } });
        }
        if (document.hidden) {
          pageTitle ??= document.title;
          document.title = `Pesan baru dari ${event.peer.name}`;
        }
      } else if (event.type === "unread") setUnread(event.unread);
      emit(event);
    }

    async function connect() {
      clearTimeout(retry);
      source?.close();
      source = null;
      try {
        // Tiketnya singkat, jadi setiap sambungan memakai tiket baru.
        const { ticket } = await chatApi<{ ticket: string }>("ticket", { method: "POST" });
        if (stopped) return;
        const opened = new EventSource(`${streamUrl}?ticket=${encodeURIComponent(ticket)}`);
        source = opened;
        lastSeen = Date.now();
        opened.onmessage = (message) => {
          failures = 0;
          lastSeen = Date.now();
          receive(JSON.parse(message.data));
        };
        opened.onerror = () => {
          opened.close();
          if (source === opened) source = null;
          again();
        };
      } catch (error) {
        // Sesi berakhir: tidak ada gunanya mencoba terus.
        if (error instanceof ChatError && (error.status === 401 || error.status === 403)) return;
        again();
      }
    }
    function again() {
      if (stopped) return;
      clearTimeout(retry);
      retry = setTimeout(() => void connect(), Math.min(30_000, 1000 * 2 ** failures++));
    }

    const connected = () => source?.readyState === EventSource.OPEN && Date.now() - lastSeen < SILENT_MS;
    const poll = setInterval(() => {
      if (document.hidden || connected()) return;
      if (source && Date.now() - lastSeen >= SILENT_MS) again();
      chatApi<{ unread: number }>("unread").then((result) => { setUnread(result.unread); emit({ type: "sync" }); }).catch(() => undefined);
    }, POLL_MS);

    function disconnect() {
      source?.close();
      source = null;
      clearTimeout(retry);
    }
    function onVisibilityChange() {
      clearTimeout(leave);
      if (document.hidden) {
        leave = setTimeout(disconnect, HIDDEN_MS);
        return;
      }
      if (pageTitle) document.title = pageTitle;
      pageTitle = null;
      // HP membekukan tab di latar belakang; sambungannya bisa mati tanpa pemberitahuan.
      if (!connected()) void connect();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    void connect();
    return () => {
      stopped = true;
      disconnect();
      clearTimeout(leave);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [side, account, streamUrl, toast]);

  // Notifikasi perangkat yang ditekan membuka percakapannya di tab ini.
  useEffect(() => {
    if (!side || !account || pushPermission() === "unsupported") return;
    if (pushPermission() === "granted") registerPush(account).catch(() => undefined);
    const open = (event: MessageEvent) => {
      if (event.data?.type === "open" && typeof event.data.path === "string") navigate(event.data.path);
    };
    navigator.serviceWorker.addEventListener("message", open);
    return () => navigator.serviceWorker.removeEventListener("message", open);
  }, [side, account, navigate]);

  useEffect(() => {
    if (!side || !("setAppBadge" in navigator)) return;
    void (unread > 0 ? navigator.setAppBadge(unread) : navigator.clearAppBadge()).catch(() => undefined);
  }, [side, unread]);

  const value = useMemo(() => ({ side, account, unread, setUnread, subscribe, setOpenThread }), [side, account, unread, subscribe, setOpenThread]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error("useChat harus dipakai di dalam ChatProvider");
  return context;
}
