import { useEffect, useSyncExternalStore } from "react";
import useAuth from "./useAuth";

const guest = "localChef.cart.guest";
const read = key => localStorage.getItem(key) || "";
function parse(raw) {
  try {
    const value = JSON.parse(raw);
    if (Array.isArray(value.items) && value.items.length <= 20 &&
      /^[a-f0-9]{24}$/.test(value.requestId) &&
      value.items.every(i => /^[a-f0-9]{24}$/.test(i.mealId) &&
        Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 99)) return value;
  } catch { /* Start empty if browser data was cleared or damaged. */ }
  return { items: [] };
}
function save(key, items) {
  const requestId = crypto.randomUUID().replaceAll("-", "").slice(0, 24);
  localStorage.setItem(key, JSON.stringify({ items, requestId }));
  window.dispatchEvent(new Event("cartchange"));
}
function subscribe(fn) {
  window.addEventListener("storage", fn);
  window.addEventListener("cartchange", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("cartchange", fn);
  };
}

export default function useCart() {
  const { user } = useAuth();
  const key = user ? "localChef.cart.user." + user.uid : guest;
  const raw = useSyncExternalStore(subscribe, () => read(key));
  const { items, requestId } = parse(raw);
  useEffect(() => {
    if (key === guest) return;
    const pending = parse(read(guest)).items;
    if (!pending.length) return;
    const merged = parse(read(key)).items;
    const remaining = [];
    for (const item of pending) {
      const existing = merged.find(i => i.mealId === item.mealId);
      if (existing) existing.quantity = Math.min(99, existing.quantity + item.quantity);
      else if (merged.length < 20) merged.push(item);
      else remaining.push(item);
    }
    save(key, merged);
    save(guest, remaining);
  }, [key]);

  function setQuantity(mealId, quantity) {
    const current = parse(read(key)).items;
    const remaining = current.filter(item => item.mealId !== mealId);
    if (quantity && remaining.length >= 20) return;
    if (!quantity) return save(key, remaining);
    const item = current.find(i => i.mealId === mealId);
    if (item) item.quantity = quantity;
    else current.push({ mealId, quantity });
    save(key, current);
  }
  return { items, requestId, setQuantity, clear: () => {
    if (read(key) === raw) save(key, []);
  } };
}
