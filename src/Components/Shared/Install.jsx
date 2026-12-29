import { useEffect, useRef, useState } from "react";

let deferred;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferred = event;
  window.dispatchEvent(new Event("install-ready"));
});

export default function Install() {
  const dialog = useRef(null);
  const [ready, setReady] = useState(!!deferred);
  const [installed, setInstalled] = useState(() => matchMedia("(display-mode: standalone)").matches || !!navigator.standalone);
  useEffect(() => {
    const show = () => setReady(true);
    const done = () => { deferred = null; setInstalled(true); };
    window.addEventListener("install-ready", show);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("install-ready", show);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  async function install() {
    if (!ready || !deferred) return dialog.current.showModal();
    const prompt = deferred;
    deferred = null;
    setReady(false);
    try { await prompt.prompt(); await prompt.userChoice; }
    catch { dialog.current?.showModal(); }
  }
  if (installed) return null;
  return <div className="mb-6 flex justify-center">
    <button type="button" className="min-h-12 rounded-xl bg-orange-100 px-5 font-bold text-orange-950 hover:bg-orange-200" onClick={install}>Install LocalChef</button>
    <dialog ref={dialog} aria-labelledby="install-title" className="fixed inset-0 m-auto w-[min(26rem,90vw)] rounded-3xl bg-white p-6 text-gray-950 backdrop:bg-black/60 dark:bg-gray-800 dark:text-white">
      <h2 className="text-xl font-bold" id="install-title">Install LocalChef</h2>
      <p className="my-4">On iPhone or iPad, open this site in Safari, tap Share and choose Add to Home Screen.</p>
      <p>On Android or desktop, look for Install app or Add to Home screen in your browser menu. If neither appears, you can bookmark the site.</p>
      <form method="dialog"><button className="mt-5 min-h-11 rounded-xl bg-orange-700 px-5 font-bold text-white">Close</button></form>
    </dialog>
  </div>;
}
