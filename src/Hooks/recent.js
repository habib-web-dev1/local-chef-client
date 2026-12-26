export const historyKey = uid => "localchef:recent:" + (uid || "guest");
export function readRecent(uid) {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey(uid)));
    return Array.isArray(saved) ? saved.filter(id => typeof id === "string" && /^[a-f0-9]{24}$/.test(id)).slice(0, 12) : [];
  } catch { return []; }
}
export function remember(uid, id) {
  try {
    const views = [id, ...readRecent(uid).filter(other => other !== id)].slice(0, 12);
    localStorage.setItem(historyKey(uid), JSON.stringify(views));
  } catch { /* Private browsing may block storage. */ }
}
