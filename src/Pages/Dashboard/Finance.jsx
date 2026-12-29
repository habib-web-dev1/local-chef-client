import { useState } from "react";
import Swal from "sweetalert2";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useTitle from "../../Hooks/useTitle";
import { money, useOverview } from "./useOverview";

const panel = "rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-5";
const field = "min-h-11 min-w-0 rounded-xl border border-gray-300 bg-white px-3 dark:border-gray-600 dark:bg-gray-900";
const button = "min-h-11 rounded-xl bg-orange-700 px-4 py-2 font-bold text-white hover:bg-orange-800 disabled:opacity-50";
const modes = { cod: "Cash on delivery", stripe: "Stripe test", legacy: "Earlier orders" };
const usd = cents => money(cents / 100);
const due = row => row.method === "cod" && !row.settledAt && row.fee > 0;

export default function Finance({ admin = false }) {
  const title = admin ? "Platform finances" : "My earnings";
  useTitle(title);
  const api = useAxiosSecure();
  const { data, isPending, isError, refetch } = useOverview(admin ? "/finance/admin" : "/finance/earnings");
  const [method, setMethod] = useState("cod");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);

  async function save(path, payload, message) {
    if (!(await Swal.fire({ title: message, showCancelButton: true, confirmButtonText: "Confirm",
      confirmButtonColor: "#c2410c" })).isConfirmed) return;
    setBusy(true);
    try {
      await api.patch("/finance/" + path, payload);
    } catch {
      await Swal.fire("Check the latest figures", "Refresh and verify the record before retrying.", "warning");
    } finally {
      await refetch();
      setBusy(false);
    }
  }

  if (isPending) return <p role="status">Loading financial records…</p>;
  if (isError) return <button className={button} onClick={() => refetch()}>Retry loading finances</button>;
  const rows = data.rows.filter(row => row.method === method);
  const sum = fn => usd(rows.reduce((value, row) => value + fn(row), 0));
  const visible = rows.filter(row => [row.kitchen, row.meal, row.id].join(" ").toLowerCase().includes(search.trim().toLowerCase())
    && (filter === "all" || (filter === "due" ? due(row) : filter === "earned" ? row.earned : row.payment === filter)));
  const cash = method === "cod";

  return <section className="mx-auto max-w-6xl space-y-5 text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-black">{title}</h1>
      <button className={field} onClick={() => refetch()}>Refresh</button>
    </header>
    <div className={panel + " flex flex-wrap items-center justify-between gap-4"}>
      <div className="max-w-lg">
        <h2 className="text-lg font-bold">Current commission · {data.bps / 100}%</h2>
        <p className="text-sm opacity-80">Each order keeps its checkout rate. Commission applies to discounted meals on paid, delivered orders. The chef keeps the full delivery fee.</p>
      </div>
      {admin && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        const bps = Math.round(event.currentTarget.elements.rate.valueAsNumber * 100);
        if (bps !== data.bps) save("rate", { bps }, "Apply " + bps / 100 + "% to future orders?");
      }}>
        <label className="text-sm font-semibold">New rate (%)
          <input key={data.bps} className={field + " mt-1 block w-28"} required type="number" min="0" max="100" step="0.01" defaultValue={data.bps / 100} name="rate" />
        </label>
        <button className={button} disabled={busy}>Update rate</button>
      </form>}
    </div>
    <div className="flex flex-wrap gap-2">
      {Object.entries(modes).map(([id, label]) => <button key={id} aria-pressed={id === method}
        className={id === method ? button : field} onClick={() => { setMethod(id); setFilter("all"); setSearch(""); }}>{label}</button>)}
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[[admin ? "Platform commission" : "Net earnings", sum(r => admin ? r.fee : r.net)],
        ["Delivered sales", sum(r => r.earned ? r.gross : 0)],
        [admin ? "Chef earnings" : "Platform fee", sum(r => admin ? r.net : r.fee)],
        cash ? ["Commission outstanding", sum(r => due(r) ? r.fee : 0)] : ["Refunded", sum(r => r.payment === "refunded" ? r.gross : 0)]]
        .map(([label, value], i) => <div key={label} className={i ? panel : "rounded-2xl bg-emerald-950 p-5 text-white"}>
          <p className="text-sm">{label}</p><strong className="mt-2 block text-2xl tabular-nums">{value}</strong>
        </div>)}
    </div>
    <p className="text-sm">{cash ? "Chefs collect cash directly. Commission is settled offline. Recording a receipt moves no money." :
      method === "stripe" ? "Simulated payments only. These amounts are excluded from cash balances." : "Historical records are shown separately with no retroactive commission."}</p>
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="mr-auto text-xl font-bold">Orders ({visible.length})</h2>
      <input className={field + " max-w-full"} type="search" aria-label="Search orders" placeholder="Order, meal or kitchen" value={search} onChange={e => setSearch(e.target.value)} />
      <select className={field} aria-label="Filter transactions" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All records</option><option value="earned">Earned</option>
        {cash ? <><option value="due">Commission due</option><option value="cash_due">Cash due</option><option value="void">Voided</option><option value="refund_pending">Return pending</option><option value="refunded">Cash returned</option></> :
          <><option value="unpaid">Unpaid</option><option value="refunded">Refunded</option><option value="refund_pending">Refund pending</option><option value="refund_failed">Refund failed</option></>}
      </select>
    </div>
    {!visible.length && <p className={panel}>No matching orders in {modes[method]}.</p>}
    {visible.map(row => <article key={row.id} className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="text-xs opacity-80">#{row.id.slice(-8)} · {new Date(row.date).toLocaleDateString()}</p>
          <h3 className="font-bold">{row.meal}</h3>{admin && <p>{row.kitchen}</p>}</div>
        <span className="rounded-xl bg-orange-50 px-3 py-2 text-sm font-semibold capitalize text-orange-950">{row.stage?.replaceAll("_"," ")} · {row.payment.replaceAll("_"," ")}</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-200 pt-3 text-sm sm:grid-cols-4 dark:border-gray-700">
        {[["Total",row.gross],["Delivery",row.delivery],["Fee (" + row.bps / 100 + "%)",row.fee],["Chef net",row.net]].map(([label,value]) =>
          <div key={label}><dt>{label}</dt><dd className="text-base font-bold">{usd(value)}</dd></div>)}
      </dl>
      {due(row) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <strong>Commission due · {usd(row.fee)}</strong>
        {admin && <button className={button} disabled={busy} onClick={() => save("settle/" + row.id, { cents: row.fee },
          "Confirm receipt of " + usd(row.fee) + " from " + row.kitchen + " for #" + row.id.slice(-8) + "?")}>Record commission received</button>}
      </div>}
      {row.credit>0 && <p className="mt-3 font-semibold">Reconcile {usd(row.credit)} of previously paid commission offline.</p>}
      {row.settledAt && <p className="mt-3 text-sm font-semibold">Commission received · {new Date(row.settledAt).toLocaleDateString()}</p>}
    </article>)}
  </section>;
}
