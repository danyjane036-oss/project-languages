// Lưu bản sao để mở được khi mất mạng. Luôn lấy bản mới khi có mạng.
const CACHE = "jp-v2";
const FILES = ["./", "./index.html", "./css/style.css", "./js/app.js", "./data/jp-n5.js", "./data/jp-n4.js", "./manifest.json", "./icons/icon-192.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
