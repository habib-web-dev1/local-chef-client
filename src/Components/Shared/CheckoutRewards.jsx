import { Link } from "react-router";
import { FaGift } from "react-icons/fa";
import { money } from "../../Pages/Dashboard/useOverview";

const field = "min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-base uppercase dark:border-gray-600 dark:bg-gray-900";
export default function CheckoutRewards({ cash, query, applied, apply, busy, draft, setDraft }) {
  const { data, error, isFetching, refetch } = query;
  const { coupon, referral } = draft;
  const setCoupon = coupon => setDraft({ ...draft, coupon });
  const setReferral = referral => setDraft({ ...draft, referral });
  const dirty = coupon !== applied.coupon || referral !== applied.referral;
  const submit = () => apply({ ...applied, coupon, referral });
  const enter = e => {
    if (e.key === "Enter") { e.preventDefault(); submit(); }
  };
  function reset() {
    setDraft({ coupon: "", referral: "" });
    apply({ coupon: "", referral: "", redeem: false });
  }
  return <fieldset disabled={busy} className="min-w-0 space-y-3 rounded-2xl bg-orange-50 p-4 text-sm text-gray-950 dark:bg-gray-800 dark:text-white">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="flex items-center gap-2 text-base"><FaGift className="text-orange-700 dark:text-orange-400" /> Rewards</strong>
      <Link className="font-semibold underline" to="/dashboard/rewards">My offers</Link>
    </div>
    <label className="block font-semibold">Coupon
      <input className={field + " mt-1"} maxLength={24} value={coupon} autoComplete="off" onKeyDown={enter}
        onChange={e => setCoupon(e.target.value.trim().toUpperCase())} />
    </label>
    <p>A coupon replaces the automatic first-order discount.</p>
    {cash && (data?.canRefer || referral || applied.referral) && <label className="block font-semibold">Friend’s referral code
      <input className={field + " mt-1"} autoComplete="off" value={referral} maxLength={24} onKeyDown={enter}
        onChange={e => setReferral(e.target.value.trim().toUpperCase())} />
      <span className="mt-1 block font-normal">Both earn 100 points after $5 in meals are delivered on your first cash order.</span>
    </label>}
    <div className="flex flex-wrap gap-2">
      <button className="min-h-11 rounded-xl bg-gray-900 px-4 font-bold text-white disabled:opacity-50 dark:bg-white dark:text-gray-900"
        type="button" disabled={!dirty || isFetching} onClick={submit}>Apply codes</button>
      {(coupon || referral || applied.coupon || applied.referral || applied.redeem) &&
        <button type="button" className="min-h-11 px-2 font-semibold underline" onClick={reset}>Reset</button>}
    </div>
    {cash && data?.balance > 0 && <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" disabled={dirty || isFetching} checked={applied.redeem} className="size-5 shrink-0 accent-orange-700"
        onChange={e => apply({ ...applied, redeem: e.target.checked })} />
      Use points ({data.balance} available) · up to 25% of discounted meals
    </label>}
    {dirty && <p role="status">Apply or reset your changes before checkout.</p>}
    {isFetching && <p role="status">Checking offers…</p>}
    {error && <div role="alert">{error.response?.data?.message || "Offers could not be verified."} <button type="button" className="min-h-11 underline" onClick={() => refetch()}>Retry</button></div>}
    {!dirty && data && <div role="status" className="space-y-1 font-semibold text-emerald-800 dark:text-emerald-300">
      {data.discount > 0 && <p className="flex flex-wrap justify-between gap-1"><span>{data.first ? "First order" : applied.coupon} · {data.percent}%{data.first ? " (up to $5)" : ""}</span><span>−{money(data.discount / 100)}</span></p>}
      {data.points > 0 && <p>{data.points} points · −{money(data.points / 100)}</p>}
      {applied.referral && <p>Referral accepted</p>}
    </div>}
    {!cash && <p>Stripe test orders don’t earn or spend points.</p>}
  </fieldset>;
}
