import { useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FaGift, FaTicketAlt, FaRegCopy } from "react-icons/fa";
import useTitle from "../../Hooks/useTitle";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { money, useOverview } from "./useOverview";

const card = "min-w-0 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6";
const field = "mt-2 block min-h-12 w-full min-w-0 max-w-full rounded-xl border border-gray-300 bg-white px-3 text-base font-normal dark:border-gray-600 dark:bg-gray-900";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-2 font-semibold text-white hover:bg-orange-800 disabled:opacity-60";

function Copy({ code }) {
  const [message, setMessage] = useState("Copy code");
  return <button className="inline-flex min-h-11 items-center gap-2 font-semibold underline" onClick={async () => {
    try { await navigator.clipboard.writeText(code); setMessage("Copied"); }
    catch { setMessage("Select the code to copy"); }
  }}><FaRegCopy aria-hidden /> <span aria-live="polite">{message}</span></button>;
}

function Balance({ data }) {
  return <>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0 rounded-3xl bg-emerald-950 p-6 text-white">
        <h2 className="flex items-center gap-2 font-semibold text-emerald-200"><FaGift /> Available points</h2>
        <p className="my-3 text-4xl font-black tabular-nums">{data.balance}</p>
        <p>Worth {money(data.balance / 100)} toward a cash order.</p>
        <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-white/25 pt-4 text-sm">
          {[["Meals", data.earned], ["Referrals", data.referralPoints], ["Used or held", data.spent]].map(([label, count]) =>
            <div key={label}><dt className="text-emerald-100">{label}</dt><dd className="mt-1 text-lg font-bold">{count}</dd></div>)}
        </dl>
      </div>
      <div className={card}>
        <h2 className="text-xl font-bold">Invite a friend</h2>
        <p className="mt-2 text-sm">Share your code before their first cash order. You each earn 100 points once at least $5 of discounted meals from that order are delivered.</p>
        <div className="my-2 flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-orange-50 px-3 py-2 text-orange-950">
          <code className="select-all font-bold">{data.code}</code><Copy code={data.code} />
        </div>
        <p className="text-sm">{data.referrals} qualifying referrals</p>
      </div>
    </div>
    <div className={card + " space-y-2"}>
      {data.first && <h2 className="text-xl font-bold text-orange-800 dark:text-orange-300">10% off your first cash order, up to $5</h2>}
      <p>Earn one point per whole dollar of meals delivered by each kitchen on cash orders. 100 points save $1. Redeem up to 25% of the discounted food total at checkout.</p>
      <p className="text-sm opacity-80">Delivery fees are excluded. Cancelled orders release held points. Stripe sandbox orders are tracked separately and earn no points.</p>
      <Link to="/meals" className={button}>Browse meals</Link>
    </div>
  </>;
}

export default function Rewards({ admin = false }) {
  const title = admin ? "Promotions" : "My rewards";
  useTitle(title);
  const api = useAxiosSecure();
  const cache = useQueryClient();
  const { data, isPending, isError, refetch } = useOverview(admin ? "/rewards/coupons" : "/rewards");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function save(action, message, form) {
    setBusy(true);
    setNotice("");
    try {
      await action();
      form?.reset();
      setNotice(message);
      await cache.invalidateQueries({ queryKey: ["overview"] });
    } catch (error) {
      setNotice(error.response?.data?.message || "Refresh and check the promotion before retrying.");
    } finally { setBusy(false); }
  }
  function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const payload = {
      code: values.code.toUpperCase(), percent: Number(values.percent),
      minCents: Math.round(Number(values.minimum) * 100), expiresAt: new Date(values.end).toISOString(),
    };
    save(() => api.post("/rewards/coupons", payload), "Published " + payload.code, form);
  }
  if (isPending) return <p role="status">Loading offers…</p>;
  if (isError) return <button className={button} onClick={() => refetch()}>Retry loading offers</button>;
  const coupons = admin ? data : data.coupons;
  return <section className="mx-auto max-w-5xl space-y-5 text-gray-950 [overflow-wrap:anywhere] dark:text-gray-100">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-black">{title}</h1>
      <button className="min-h-11 font-semibold underline" onClick={() => refetch()}>Refresh</button>
    </header>
    {!admin ? <Balance data={data} /> :
      <form onSubmit={create} className={card + " space-y-4"}>
        <h2 className="text-xl font-bold">Create a coupon</h2>
        <p>Published offers are visible to all customers. Discounts reduce meal revenue before commission. Delivery fees stay unchanged.</p>
        <div className="grid gap-4 text-sm font-semibold sm:grid-cols-2">
          <label className="min-w-0">Code (3–24 letters, numbers, _ or -)
            <input className={field + " uppercase"} name="code" pattern="[A-Za-z0-9_\-]{3,24}" maxLength={24} required /></label>
          <label>Discount (%)<input className={field} type="number" min="1" max="50" name="percent" required /></label>
          <label>Minimum meal spend ($)<input className={field} name="minimum" type="number" step="0.01" min="0" defaultValue="0" required /></label>
          <label className="min-w-0">Expires (local time)<input className={field} type="datetime-local" name="end" required /></label>
        </div>
        <button disabled={busy} className={button}>Publish coupon</button>
        <p role="status">{notice}</p>
      </form>}
    <h2 className="flex items-center gap-2 text-xl font-bold"><FaTicketAlt className="text-orange-600" /> {admin ? "Coupon management" : "Available coupons"}</h2>
    <p className="text-sm">One use per account per code. A coupon replaces the first-order offer. Stripe tests have separate eligibility.</p>
    {!coupons.length && <p className={card}>No coupons available right now.</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {coupons.map(c => {
        const expired = new Date(c.expiresAt) <= new Date();
        return <article key={c._id} className={card + " space-y-2"}>
          <h3 className="text-2xl font-bold">{c.percent}% off meals</h3>
          <p>Minimum {money(c.minCents / 100)} · {expired ? "Expired" : "Ends"} {new Date(c.expiresAt).toLocaleString()}</p>
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-dashed pt-3">
            <code className="select-all font-bold">{c._id}</code>
            {admin ? !expired && <button className={button} disabled={busy} onClick={() =>
              save(() => api.patch("/rewards/coupons/" + c._id, { active: !c.active }), c._id + (c.active ? " paused" : " resumed"))}>
              {c.active ? "Pause" : "Resume"}</button> : data.used.includes(c._id) ? "Used on cash order" : <Copy code={c._id} />}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
