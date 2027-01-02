"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { PageIcon } from "@/components/page";
import { useToast } from "@/components/Toast";
import { Button } from "@/components/ui";
import { useInstallMode } from "@/components/mobile/install-prompt";
import type { ChatSide } from "@/lib/chat";
import { enablePush, pushPermission, type PushPermission } from "@/lib/push";
import { useChat } from "./ChatProvider";

const subscribe = () => () => undefined;

/** Ajakan menyalakan notifikasi perangkat. Hilang setelah izinnya dijawab. */
export function ChatNotificationPrompt({ side }: { side: ChatSide }) {
  const { account } = useChat();
  const toast = useToast();
  const installMode = useInstallMode();
  const initial = useSyncExternalStore<PushPermission>(subscribe, pushPermission, () => "granted");
  const [answer, setAnswer] = useState<PushPermission | null>(null);
  const [busy, setBusy] = useState(false);
  const permission = answer ?? initial;

  async function enable() {
    if (!account) return;
    setBusy(true);
    try {
      const result = await enablePush(account);
      setAnswer(result);
      if (result === "granted") toast.success("Notifikasi chat menyala di perangkat ini.");
      else if (result === "denied") toast.warning("Izin notifikasi ditolak. Anda bisa mengubahnya di pengaturan browser.");
    } catch {
      toast.error("Notifikasi belum bisa dinyalakan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  // iPhone baru mendukung notifikasi setelah Serahin dipasang di layar utama.
  const needsInstall = permission === "unsupported" && installMode === "ios";
  if (permission !== "default" && !needsInstall) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sun-300 bg-sun-50 px-4 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sun-200 text-sand-900"><PageIcon name="chat" className="h-4.5 w-4.5" /></span>
      <p className="min-w-52 flex-1 text-sm leading-6 text-sand-700">
        {needsInstall
          ? <>Supaya pesan baru muncul sebagai notifikasi di iPhone, <Link href={side === "BUYER" ? "/account/profile" : "/panduan/aplikasi"} className="font-bold text-brand-700 hover:underline">pasang Serahin di layar utama</Link> dulu.</>
          : "Nyalakan notifikasi supaya pesan baru tetap terlihat saat Serahin ditutup."}
      </p>
      {!needsInstall && <Button type="button" loading={busy} onClick={() => void enable()} className="min-h-10">Nyalakan notifikasi</Button>}
    </div>
  );
}
