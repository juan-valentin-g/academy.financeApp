// shellCache and shellUrls are embedded by the production build.
const assetPaths = new Set(shellUrls.filter(path => path !== "/"));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(shellCache);
    await cache.addAll(shellUrls.map(url => new Request(url, { cache: "reload" })));
    // The stage-three worker only handled alerts and has no shell to preserve.
    if (self.registration.active?.scriptURL.endsWith("/sw.js")) await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("pixel-cartera-shell-") && key !== shellCache).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isHome = request.mode === "navigate" && url.pathname === "/";
  if (!isHome && !assetPaths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(shellCache);
    const response = await cache.match(isHome ? "/" : url.pathname, { ignoreVary: true });
    return response ?? fetch(request);
  })());
});
