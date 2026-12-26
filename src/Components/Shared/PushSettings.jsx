import { useEffect, useState } from "react";
import useAuth from "../../Hooks/useAuth";
import { supported, currentPush, enablePush, disablePush } from "../../Hooks/browserPush";

export default function PushSettings() {
  const { user } = useAuth();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(true);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    let active = true;
    currentPush().then(sub => {
      if (active) setOn(!!sub && localStorage.getItem("localchef.push") === user.uid);
    }).catch(() => { if (active) setFeedback("Check your browser permissions."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [user.uid]);
  async function toggle() {
    setBusy(true);
    try {
      if (on) await disablePush();
      else await enablePush(user.uid);
      setFeedback(on ? "Browser notifications off." : "Browser notifications enabled.");
      setOn(!on);
    } catch (error) {
      setFeedback(error.name === "Error" ? error.message : "Unable to change alerts. Check site permissions and try again.");
    } finally { setBusy(false); }
  }
  return <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-orange-50 p-5 text-orange-950 dark:bg-gray-800 dark:text-white">
    <div className="min-w-0 flex-1 basis-56">
      <h2 className="font-bold">Browser notifications</h2>
      <p className="mt-1 text-sm">{supported() ? "Get alerts on this device, even when the tab is closed. Signing out turns them off." : "This browser doesn’t support push here. You can still see updates in your inbox."}</p>
      <p role="status" className="text-sm font-semibold">{feedback}</p>
    </div>
    {supported() && <button disabled={busy} aria-pressed={on} onClick={toggle}
      className="min-h-11 rounded-xl bg-orange-700 px-4 font-semibold text-white disabled:opacity-60">{on ? "Disable alerts" : "Enable alerts"}</button>}
  </section>;
}
