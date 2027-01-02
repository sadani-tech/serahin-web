import { chatApi } from "@/lib/chat";

/** Notifikasi perangkat (Web Push) untuk chat. Hanya dipanggil dari browser. */

/** Akun dan alamat perangkat yang terakhir didaftarkan, supaya tidak dikirim ulang di tiap halaman. */
const SAVED_KEY = "serahin-push";

export type PushPermission = "unsupported" | NotificationPermission;

export function pushPermission(): PushPermission {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window ? Notification.permission : "unsupported";
}

/** Minta izin, lalu daftarkan perangkat ini. Harus dipanggil dari ketukan pengguna. */
export async function enablePush(account: string): Promise<PushPermission> {
  const permission = await Notification.requestPermission();
  if (permission === "granted") await registerPush(account);
  return permission;
}

/** Izin yang sudah pernah diberikan dipakai lagi, termasuk setelah berganti akun di perangkat ini. */
export async function registerPush(account: string): Promise<void> {
  const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  let subscription = await registration.pushManager.getSubscription();
  const saved = localStorage.getItem(SAVED_KEY);
  if (subscription && saved === `${account} ${subscription.endpoint}`) return;
  if (!subscription) {
    await navigator.serviceWorker.ready;
    const { publicKey } = await chatApi<{ publicKey: string }>("push-key");
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  }
  const { endpoint, keys } = subscription.toJSON();
  await chatApi("push", { method: "POST", body: { endpoint, p256dh: keys?.p256dh, auth: keys?.auth } });
  localStorage.setItem(SAVED_KEY, `${account} ${endpoint}`);
}

/** Saat keluar: perangkat ini berhenti menerima pesan akun tersebut. Server menghapus alamatnya saat kiriman berikutnya ditolak. */
export async function dropPush(): Promise<void> {
  if (pushPermission() !== "granted") return;
  localStorage.removeItem(SAVED_KEY);
  const unsubscribe = async () => {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager.getSubscription();
    await subscription?.unsubscribe();
  };
  // Keluar tidak boleh tertahan oleh layanan push yang lambat.
  await Promise.race([unsubscribe().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 2000))]);
}
