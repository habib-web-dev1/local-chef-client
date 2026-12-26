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
      body: "Open LocalChef to see the details.", tag: id, data: { target }, icon: "/favicon.ico",
    }),
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => list.forEach(c => c.postMessage("refresh"))),
  ]));
});
self.addEventListener("notificationclick", event => {
  const target = new URL(event.notification.data.target, self.location.origin);
  event.notification.close();
  if (target.origin === self.location.origin) event.waitUntil(clients.openWindow(target.href));
});
