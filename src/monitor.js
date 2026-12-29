const reported = new Set();
export function report(type) {
  if (!import.meta.env.PROD || reported.has(type)) return;
  reported.add(type);
  const segment = location.pathname.split("/")[1];
  const area = !segment ? "home" : ["meal","meals"].includes(segment) ? "menu" :
    segment === "chefs" ? "kitchens" : ["order","cart"].includes(segment) ? "checkout" :
    segment === "dashboard" ? "dashboard" : "other";
  fetch(import.meta.env.VITE_SERVER_URL + "/monitor/events", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ area, type }), credentials: "omit", referrerPolicy: "no-referrer", keepalive: true,
  }).catch(() => {});
}

window.addEventListener("error", () => report("runtime"));
window.addEventListener("unhandledrejection", () => report("promise"));
window.addEventListener("vite:preloadError", () => report("chunk"));
