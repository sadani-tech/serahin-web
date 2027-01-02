// Service worker khusus notifikasi chat. Sengaja tanpa cache dan tanpa handler
// "fetch", jadi tidak memengaruhi cara halaman dimuat.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const windows = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });
// Safari mencabut izin bila ada push yang tidak menampilkan notifikasi.
const ALWAYS_SHOW = /^((?!chrome|android|crios|fxios).)*safari/i.test(self.navigator.userAgent);

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    windows().then((open) => {
      // Serahin sedang dilihat: pesannya sudah muncul di halaman.
      if (!ALWAYS_SHOW && open.some((client) => client.visibilityState === "visible")) return;
      return self.registration.showNotification(data.title || "Serahin", {
        body: data.body || "Ada pesan baru.",
        icon: "/icon.png",
        tag: data.tag,
        renotify: Boolean(data.tag),
        data: { path: data.path || "/" },
      });
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { path } = event.notification.data;
  event.waitUntil(
    windows().then(async (open) => {
      if (!open.length) return self.clients.openWindow(path);
      const client = await open[0].focus();
      client.postMessage({ type: "open", path });
    }),
  );
});
