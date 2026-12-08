// Increment this when the shell changes so installed PWAs replace stale assets.
const CACHE = "daylight-next-shell-v5";
const ASSETS = ["/", "/manifest.webmanifest", "/dashboard/index.html", "/dashboard/styles.css", "/dashboard/mobile.css", "/dashboard/juice.css", "/dashboard/daylight.css", "/dashboard/juice-cleaner.css", "/dashboard/app.js", "/dashboard/assistant.js", "/dashboard/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put("/", copy));
      return response;
    }).catch(() => caches.match("/")));
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).pathname.startsWith("/dashboard/")) caches.open(CACHE).then((cache) => cache.put(event.request, response.clone()));
    return response;
  })));
});
