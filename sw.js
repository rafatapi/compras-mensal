const scope = self.registration.scope;
const prefix = `compras-mensal-${scope}-`;
const cacheName = `${prefix}v3`;
const files = [
  "index.html", "style.css", "app.js", "manifest.webmanifest",
  "icon-180.png", "icon-192.png", "icon-512.png",
].map((file) => new URL(file, scope).href);
const [home] = files;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files.map((url) => new Request(url, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(prefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;

  const url = new URL(request.url);
  url.search = "";
  const appPage = request.mode === "navigate" && (url.href === scope || url.href === home);
  if (appPage || files.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(appPage ? home : url.href) || fetch(request);
    })());
  }
});
