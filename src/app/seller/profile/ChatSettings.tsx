"use client";

import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/Toast";
import { Card, CardHeader } from "@/components/ui";
import { setChatChannel, type ChatChannel } from "./actions";

/** Jalur chat yang ditawarkan ke pembeli. Setiap perubahan langsung tersimpan. */
export function ChatSettings({ inApp, whatsapp, phone, phoneReady }: { inApp: boolean; whatsapp: boolean; phone: string | null; /** Nomor toko bisa dibuka di WhatsApp. */ phoneReady: boolean }) {
  const [shown, setShown] = useOptimistic({ inApp, whatsapp }, (current, change: Partial<Record<ChatChannel, boolean>>) => ({ ...current, ...change }));
  const [busy, startTransition] = useTransition();
  const toast = useToast();

  function change(channel: ChatChannel, label: string, on: boolean) {
    startTransition(async () => {
      setShown({ [channel]: on });
      const { error } = await setChatChannel(channel, on);
      if (error) toast.error(error);
      else toast.success(`${label} ${on ? "dinyalakan" : "dimatikan"}.`);
    });
  }

  const rows: Array<{ channel: ChatChannel; label: string; hint: string }> = [
    { channel: "inApp", label: "Chat di Serahin", hint: "Pembeli mengirim pesan dari Serahin dan Anda membalas di menu Chat." },
    {
      channel: "whatsapp",
      label: "Chat lewat WhatsApp",
      hint: phoneReady ? `Tombolnya membuka WhatsApp ke ${phone}. Nomor ini terlihat oleh pembeli.` : "Tombolnya baru muncul setelah nomor WhatsApp toko diisi dengan benar di atas.",
    },
  ];

  return (
    <Card id="chat" className="scroll-mt-24">
      <CardHeader title="Chat dengan pembeli" subtitle="Tombolnya tampil di halaman toko, produk, dan pesanan." />
      <div className="divide-y divide-sand-100">
        {rows.map(({ channel, label, hint }) => (
          <label key={channel} className="flex cursor-pointer items-start gap-3 px-4 py-3.5 sm:px-5">
            <input type="checkbox" checked={shown[channel]} disabled={busy} onChange={(event) => change(channel, label, event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
            <span className="min-w-0 text-sm"><b className="text-sand-900">{label}</b><span className="block break-words leading-6 text-sand-500">{hint}</span></span>
          </label>
        ))}
      </div>
      {!shown.inApp && !shown.whatsapp && <p className="border-t border-sand-100 bg-sun-50 px-4 py-3 text-sm leading-6 text-sand-700 sm:px-5">Keduanya mati, jadi pembeli tidak melihat tombol chat di toko Anda.</p>}
    </Card>
  );
}
