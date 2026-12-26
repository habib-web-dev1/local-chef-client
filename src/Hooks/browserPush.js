import { api } from "./useAxiosSecure";

export const supported = () => window.isSecureContext && "serviceWorker" in navigator &&
  "PushManager" in window && "Notification" in window;

export async function currentPush() {
  if (!supported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration?.pushManager.getSubscription();
}

export async function enablePush(uid) {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw Error("Allow notifications in your browser settings first.");
  const { data } = await api.get("/push");
  if (!data.publicKey) throw Error("Browser alerts are unavailable on this server.");
  await navigator.serviceWorker.register("/push-sw.js");
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  if (existing && localStorage.getItem("localchef.push") !== uid) await existing.unsubscribe();
  const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.publicKey });
  try {
    await api.post("/push", sub.toJSON());
    localStorage.setItem("localchef.push", uid);
  } catch (error) {
    await sub.unsubscribe();
    throw error;
  }
}

export async function disablePush() {
  const sub = await currentPush();
  if (sub) {
    const removed = await sub.unsubscribe();
    try { await api.delete("/push", { data: { endpoint: sub.endpoint }, timeout: 4000 }); }
    catch (error) { if (!removed) throw error; }
  }
  localStorage.removeItem("localchef.push");
}
