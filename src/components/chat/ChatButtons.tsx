import { Icon } from "@/components/landing/icons";
import { PageIcon } from "@/components/page";
import { LinkButton } from "@/components/ui";
import { whatsappHref, type ChatStore } from "@/lib/chat";
import { publicSite } from "@/lib/public-site";

/** Yang sedang dilihat Buyer, supaya toko langsung tahu apa yang ditanyakan. */
export type ChatTopic =
  | { type: "product"; slug: string; name: string }
  | { type: "order"; id: string; name: string }
  | { type: "batch"; name: string };

function whatsappText(store: ChatStore, topic?: ChatTopic): string {
  const greeting = `Halo ${store.businessName},`;
  if (topic?.type === "product") return `${greeting} saya mau tanya soal ${topic.name} di Serahin.\n${publicSite.url}/store/${store.slug}/produk/${topic.slug}`;
  if (topic?.type === "order") return `${greeting} saya mau tanya soal pesanan saya di ${topic.name} (Serahin).`;
  if (topic) return `${greeting} saya mau tanya soal ${topic.name} di Serahin.`;
  return `${greeting} saya melihat toko Anda di Serahin dan mau bertanya.`;
}

/** Ada jalur chat yang bisa ditawarkan ke pembuka halaman ini. Akun Seller dan Admin tidak berbelanja. */
export const canChat = (store: ChatStore | null | undefined, role?: string): store is ChatStore =>
  Boolean(store && (store.chat.inApp || store.chat.whatsapp) && (!role || role === "BUYER"));

/** Tombol chat di Serahin dan chat WhatsApp, sesuai jalur yang dinyalakan Seller. */
export function ChatButtons({ store, topic, role, className = "" }: { store?: ChatStore | null; topic?: ChatTopic; /** Peran yang sedang masuk. */ role?: string; className?: string }) {
  if (!canChat(store, role)) return null;
  const { inApp, whatsapp } = store.chat;
  const query = topic?.type === "product" ? `?produk=${encodeURIComponent(topic.slug)}` : topic?.type === "order" ? `?pesanan=${encodeURIComponent(topic.id)}` : "";
  const thread = `/account/chat/${store.slug}${query}`;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {inApp && (
        <LinkButton href={role ? thread : `/account/login?callbackUrl=${encodeURIComponent(thread)}`} prefetch={false} variant="secondary" className="min-h-10 max-sm:px-3">
          <PageIcon name="chat" className="h-4.5 w-4.5" />Chat toko
        </LinkButton>
      )}
      {whatsapp && (
        <a href={whatsappHref(whatsapp, whatsappText(store, topic))} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-brand-50 px-4 py-2 max-sm:px-3 text-sm font-bold text-brand-800 ring-1 ring-inset ring-brand-200 transition hover:bg-brand-100">
          <Icon name="whatsapp" className="h-4.5 w-4.5" />WhatsApp
        </a>
      )}
    </div>
  );
}
