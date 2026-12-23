import { useState } from "react";
import { FaDownload } from "react-icons/fa";
import { api } from "../../Hooks/useAxiosSecure";

export default function ReceiptButton({ orderId }) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const { data } = await api.get("/orders/"+orderId+"/receipt", { responseType:"blob" });
      if (data.type !== "application/pdf" || await data.slice(0,5).text() !== "%PDF-") throw new Error();
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "LocalChef-" + orderId + ".pdf";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch {
      setError(true);
    } finally { setBusy(false); }
  }
  return <div>
    <button type="button" disabled={busy} onClick={download}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2 font-semibold hover:border-orange-600 disabled:opacity-50 dark:border-gray-600 dark:text-white">
      <FaDownload aria-hidden/>{busy ? "Preparing receipt..." : "Download receipt (PDF)"}
    </button>
    {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">Receipt unavailable. Refresh your order and try again.</p>}
  </div>;
}
