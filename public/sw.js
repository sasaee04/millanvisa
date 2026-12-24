const CACHE = "milan-visa-shell-v3";
const SHELL = ["/", "/manifest.webmanifest", "/logo.png", "/icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  event.respondWith(
    fetch(request).catch(() => caches.match(request).then((cached) => cached || caches.match("/"))),
  );
});

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "میلان ویزا", body: "اعلان جدید" };
  event.waitUntil(self.registration.showNotification(data.title || "میلان ویزا", { body: data.body || "", dir: "rtl", lang: "fa" }));
});
