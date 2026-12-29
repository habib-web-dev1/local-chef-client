import useTitle from "../../Hooks/useTitle";
import { useOverview } from "./useOverview";

export default function Operations() {
  useTitle("Error monitoring");
  const { data, isError, isFetching, refetch } = useOverview("/monitor/summary");
  const rows = data?.rows || [];
  const count = source => rows.reduce((sum,row) => sum + (row.source === source ? row.count : 0), 0);
  return <section className="mx-auto max-w-5xl space-y-5 text-gray-950 dark:text-white">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black sm:text-3xl">Error monitoring</h1>
      <button className="min-h-11 rounded-xl bg-orange-700 px-4 font-semibold text-white" disabled={isFetching}
        onClick={() => refetch()}>{isFetching ? "Refreshing…" : "Refresh"}</button>
    </header>
    <p>Today and the previous seven days, grouped by UTC date. Browser reports are sampled once per error type per page load. Counters expire after 30 days.</p>
    {isError && <p role="alert">Monitoring data unavailable. Try refreshing.</p>}
    {data && <>
      <div className="grid gap-4 sm:grid-cols-2">
        {["api","browser"].map(source => <div key={source} className="rounded-2xl bg-emerald-950 p-5 text-white">
          <p>{source === "api" ? "Server failures" : "Browser reports"}</p>
          <strong className="text-3xl">{count(source)}</strong></div>)}
      </div>
      {!rows.length && <p role="status">No errors reported in this period.</p>}
      <ul className="divide-y divide-gray-200 rounded-2xl bg-white px-4 dark:divide-gray-700 dark:bg-gray-800">
        {rows.map(row => <li key={row._id} className="flex flex-wrap items-center justify-between gap-2 py-4">
          <div><h2 className="font-bold capitalize">{row.source} · {row.area} · {row.type}</h2>
            <p className="text-sm">Last seen {new Date(row.lastSeen).toUTCString()}</p></div>
          <strong>{row.count} {row.count === 1 ? "event" : "events"}</strong>
        </li>)}
      </ul>
    </>}
  </section>;
}
