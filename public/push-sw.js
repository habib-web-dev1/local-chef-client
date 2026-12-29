/* global clients */
self.addEventListener("push", event => {
  const { category, path, id } = event.data?.json() || {};
  const titles = {
    messages: "New message", support: "Support ticket update", orders: "Order update",
    payments: "Payment update", reviews: "Review update", stock: "Kitchen stock update", account: "Account update",
  };
  const target = typeof path === "string" && path.startsWith("/dashboard/") ? path : "/dashboard/notifications";
  event.waitUntil(Promise.all([
    self.registration.showNotification(titles[category] || "LocalChef", {
      body: "Open LocalChef to see the details.", tag: id, data: { target }, icon: "/icon-192.png",
    }),
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => list.forEach(c => c.postMessage("refresh"))),
  ]));
});
self.addEventListener("notificationclick", event => {
  const target = new URL(event.notification.data.target, self.location.origin);
  event.notification.close();
  if (target.origin === self.location.origin) event.waitUntil(clients.openWindow(target.href));
});

const cacheName = "localchef-static-v1";
const essentials = ["/retry.js", "/offline.html", "/icon-192.png", "/icon-512.png", "/icon-180.png"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(essentials)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("localchef-static-") && name !== cacheName) await caches.delete(name);
    }
    await clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || req.headers.has("authorization")) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }
  if (url.search || !(/^\/assets\/[\w.-]+-[\w-]{8,}\.(js|css|woff2)$/.test(url.pathname) || essentials.includes(url.pathname))) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(req);
    if (cached) return cached;
    const response = await fetch(req);
    if (response.ok && !response.redirected && !response.headers.get("content-type")?.includes("text/html")) {
      try {
        const keys = await cache.keys();
        if (keys.length >= 100) {
          const oldest = keys.find(key => !essentials.includes(new URL(key.url).pathname));
          if (oldest) await cache.delete(oldest);
        }
        await cache.put(req, response.clone());
      } catch { /* A storage quota must never prevent a fresh response. */ }
    }
    return response;
  })());
});
