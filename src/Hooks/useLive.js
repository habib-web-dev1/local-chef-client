import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useAuth from "./useAuth";

export default function useLive() {
  const { user } = useAuth();
  const cache = useQueryClient();
  useEffect(() => {
    if (!user) return;
    let timer, controller, disposed = false;
    const refresh = () => {
      for (const queryKey of [["notifications", user.uid], ["overview", user.uid], ["threads", user.uid]]) {
        cache.invalidateQueries({ queryKey });
      }
    };
    async function connect() {
      if (document.hidden || disposed) return;
      const connection = new AbortController();
      controller = connection;
      const start = Date.now();
      try {
        const token = await user.getIdToken();
        const response = await fetch(import.meta.env.VITE_SERVER_URL + "/live", {
          headers: { Authorization: "Bearer " + token }, signal: connection.signal,
        });
        if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream")) return;
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        while (!connection.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          const frames = (buffer + value).split("\n\n");
          buffer = frames.pop();
          if (frames.some(frame => frame.startsWith("data:"))) refresh();
        }
      } catch {
        // The existing query intervals cover offline periods and unsupported streams.
      } finally {
        if (!disposed && !connection.signal.aborted) timer = setTimeout(connect, Date.now() - start < 5000 ? 30000 : 1000);
      }
    }
    const stop = () => { clearTimeout(timer); controller?.abort(); };
    const toggle = () => {
      stop();
      if (!document.hidden) { refresh(); connect(); }
    };
    connect();
    document.addEventListener("visibilitychange", toggle);
    navigator.serviceWorker?.addEventListener("message", refresh);
    return () => {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", toggle);
      navigator.serviceWorker?.removeEventListener("message", refresh);
    };
  }, [user, cache]);
}
