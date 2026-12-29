import OrderCase from "./OrderCase";
import ReceiptButton from "../../Components/Shared/ReceiptButton";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import Swal from "sweetalert2";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useTitle from "../../Hooks/useTitle";
import { money, useOverview } from "./useOverview";

const stages = ["pending", "accepted", "processing", "out_for_delivery", "delivered"];
const labels = {
  pending: "Placed", accepted: "Accepted", processing: "Preparing",
  out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled",
  cash_due: "Cash due", void: "No payment due", paid: "Paid", unpaid: "Unpaid", refund_pending: "Refund pending",
  refunded: "Refunded", refund_failed: "Refund failed",
};
const actions = ["Accept order", "Start preparing", "Send for delivery", "Mark delivered"];
const primary = "min-h-11 rounded-xl bg-orange-700 px-5 py-2 font-semibold text-white hover:bg-orange-800 disabled:opacity-50";
const secondary = "min-h-11 rounded-xl border border-gray-300 px-4 py-2 font-semibold dark:border-gray-600 disabled:opacity-50";
const date = value => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function Timeline({ order }) {
  const history = order.history || [];
  const current = stages.indexOf(order.status);
  return <>
    {current >= 0 ? <ol aria-label="Order progress" className="grid gap-2 sm:grid-cols-5">
      {stages.map((stage, i) => (
        <li key={stage} aria-current={current === i ? "step" : undefined}
          className={"flex items-center gap-2 text-xs font-semibold sm:block " +
            (i <= current ? "text-emerald-800 dark:text-emerald-300" : "text-gray-500 dark:text-gray-400")}>
          <span className={"block h-2 w-2 shrink-0 rounded-full sm:mb-2 sm:h-1 sm:w-full " +
            (i <= current ? "bg-emerald-600" : "bg-gray-200 dark:bg-gray-700")} />
          {labels[stage]}
        </li>
      ))}
    </ol> : <p className="font-medium">{order.cancellationReason || labels[order.status] || order.status}</p>}
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">Order history</summary>
      <ol className="mt-3 space-y-2">
        {(history.length ? history : [{ status: "pending", at: order.createdAt },
          ...(order.paidAt ? [{ status: "paid", at: order.paidAt }] : [])]).map((event, i) =>
          <li key={i} className="flex flex-wrap justify-between gap-1">
            <span>{labels[event.status] || event.status}</span>
            <time>{date(event.at)}</time>
          </li>)}
      </ol>
    </details>
  </>;
}

export default function OrderBoard({ chef = false }) {
  const title = chef ? "Order requests" : "My orders";
  useTitle(title);
  const api = useAxiosSecure();
  const cache = useQueryClient();
  const [busy, setBusy] = useState("");
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("focus") || "");
  const [filter, setFilter] = useState("All");
  const { data: orders = [], isPending, isError, refetch } = useOverview(chef ? "/orders/chef-requests" : "/orders/my-orders");
  const groups = {
    All: orders,
    Active: orders.filter(o => !["cancelled", "delivered"].includes(o.status)),
    Scheduled: orders.filter(o => o.delivery?.scheduledFor && !["cancelled","delivered"].includes(o.status))
      .sort((a,b)=>Date.parse(a.delivery.scheduledFor)-Date.parse(b.delivery.scheduledFor)),
    Cases: orders.filter(o=>o.dispute),
    Delivered: orders.filter(o => o.status === "delivered"),
    Cancelled: orders.filter(o => o.status === "cancelled"),
  };

  const matches = groups[filter].filter(order => [
    order._id, order.checkoutId, order.mealName, order.chefName, ...(order.items || []).map(item => item.mealName),
    ...(chef ? [order.userName, order.userEmail] : []),
  ].join(" ").toLowerCase().includes(search.trim().toLowerCase()));

  async function act(order, status, label) {
    if (busy) return;
    const id = order._id;
    const collecting = chef && status === "delivered" && order.payment?.status === "cash_due";
    const shared = order.checkoutCount > 1 && order.payment?.status === "unpaid";
    if (status === "recover") {
      setBusy(id);
      try {
        const { data } = await api.post("/payment/recover", { orderId:id });
        await cache.invalidateQueries();
        const messages = {
          paid:"Payment confirmed. Your order is paid.",
          cancelled:"The reservation expired. Stock has been released.",
          open:"Stripe Checkout is still open. Resume payment to finish.",
          unpaid:"Payment has not started. You can pay now.",
        };
        await Swal.fire("Payment status",messages[data.status] || "Payment is being checked. Refresh your orders before trying again.","info");
      } catch {
        await Swal.fire("Verification unavailable","Check again before paying.","warning");
      } finally { setBusy(""); }
      return;
    }
    if (status !== "pay" || shared) {
      const confirmed = await Swal.fire({
        title: label + "?",
        text: collecting ? "Only confirm once you have received " + money(order.totalPrice) + " in cash. This marks the order paid and delivered." : shared ? "This applies to all " + order.checkoutCount + " chef orders in this checkout." : status === "cancelled" && order.payment?.status === "paid"
          ? "This cancels the order and requests a full refund of " + money(order.totalPrice) + "."
          : order.mealName,
        showCancelButton: true, confirmButtonText: label, cancelButtonText: "Go back",
        confirmButtonColor: "#c2410c",
      });
      if (!confirmed.isConfirmed) return;
    }
    setBusy(id);
    try {
      if (status === "pay") {
        const { data } = await api.post("/payment/create-checkout-session", { orderId: id });
        if (!data.url) throw new Error();
        window.location.assign(data.url);
        return;
      }
      await api.patch(chef ? "/orders/" + id + "/status" : "/orders/cancel/" + id, { status, ...(collecting ? { cashCollected: true, amount: order.totalPrice } : {}) });
      await cache.invalidateQueries();
    } catch (error) {
      await refetch();
      await Swal.fire("Check order status", error.response?.data?.message || "Refresh the order before retrying.", "warning");
    } finally {
      setBusy("");
    }
  }

  if (isPending) return <p role="status" className="p-6">Loading orders...</p>;
  if (isError && !orders.length) return <p role="alert">Orders unavailable. <button className={secondary} onClick={() => refetch()}>Retry</button></p>;

  return <section className="mx-auto max-w-4xl space-y-5 text-gray-900 dark:text-gray-100">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
      <button className={secondary} onClick={() => refetch()}>Refresh</button>
    </header>
    {!chef && params.has("cash") && matches.some(o => o.payment?.status === "cash_due") &&
      <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-950">Cash order placed. Pay the amount shown for each delivery when it arrives.</p>}
    <input type="search" aria-label="Search orders" placeholder={chef ? "Order ID, meal or customer" : "Order ID, meal or chef"}
      className="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-4 dark:border-gray-600 dark:bg-gray-800"
      value={search} onChange={event=>setSearch(event.target.value)} />
    {!chef && (params.has("canceled") || params.has("retry")) && matches.some(order=>order.payment?.status==="unpaid" && order.status==="pending") &&
      <p role="status" className="rounded-xl bg-amber-50 p-4 text-amber-950">Payment wasn’t confirmed. Check payment status before resuming checkout.</p>}
    {isError && <p role="alert">Showing saved results. Refresh for updates.</p>}
    <div className="flex flex-wrap gap-2">
      {Object.entries(groups).map(([name, items]) => <button key={name} onClick={() => setFilter(name)}
        aria-pressed={name === filter} className="min-h-11 rounded-full bg-gray-100 px-4 text-sm font-semibold aria-pressed:bg-orange-700 aria-pressed:text-white dark:bg-gray-800 dark:aria-pressed:bg-orange-700">
        {name} ({items.length})
      </button>)}
    </div>
    {!matches.length && <p className="py-12 text-center">No orders in this view.</p>}
    {matches.map(order => {
      const payment = order.payment?.status;
      const index = stages.indexOf(order.status);
      const pending = index === 0;
      const active = index >= 0 && index < 4;
      const action = (status, label, style = primary) => <button disabled={!!busy}
        onClick={() => act(order, status, label)} className={style}>{label}</button>;
      return <article key={order._id} aria-busy={busy === order._id}
        className="min-w-0 space-y-5 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm [overflow-wrap:anywhere] dark:border-gray-700 dark:bg-gray-800 sm:p-6">
        <header className="flex flex-wrap items-center gap-3">
          {order.mealImage && <img className="size-16 rounded-2xl object-cover" src={order.mealImage} alt="" />}
          <div className="min-w-0 flex-1 basis-40">
            <p className="text-xs text-gray-500 dark:text-gray-300">#{order._id.slice(-8)} / {date(order.createdAt)}</p>
            <h2 className="text-lg font-bold">{order.items?.length > 1 ? order.items.length + " dishes from " + order.chefName : order.mealName}</h2>
            <p className="text-sm">{chef ? order.userName || order.userEmail : order.chefName}</p>
          </div>
          <div>
            <strong className="block text-xl">{money(order.totalPrice)}</strong>
            <span className={"text-sm font-bold " + (["paid", "refunded"].includes(payment)
              ? "text-emerald-700 dark:text-emerald-300" : "text-orange-800 dark:text-orange-300")}>
              {order.payment?.method === "cod" && "COD · "}{labels[payment] || "Payment unknown"}
            </span>
          </div>
        </header>
        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-gray-50 p-3 text-sm dark:bg-gray-900">
          {order.items?.length ? <ul className="w-full space-y-2">
            {order.items.map(item => <li key={item.mealId} className="flex flex-wrap justify-between gap-2">
              <span>{item.quantity} x <Link className="underline underline-offset-2" to={"/meal/" + item.mealId}>{item.mealName}</Link> {item.discountPercent > 0 && "(" + item.discountPercent + "% off)"}</span>
              <strong>{money(item.lineTotal)}</strong>
            </li>)}
          </ul> : <span>Qty {order.quantity}{order.unitPrice != null && " x " + money(order.unitPrice)}</span>}
          {order.discountPercent > 0 && <span>{order.discountPercent}% off included</span>}
          {order.rewards?.discount > 0 && <span>{order.rewards.coupon || "First order"} −{money(order.rewards.discount / 100)}</span>}
          {order.rewards?.points > 0 && <span>Points −{money(order.rewards.points / 100)}</span>}
          {order.deliveryFee != null && <span>Delivery {money(order.deliveryFee)}</span>}
        </div>
        <Timeline order={order} />
        <section className="space-y-2 rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-700">
          <h3 className="font-bold">Delivery details</h3>
          {chef && <p>{order.userEmail}</p>}
          {order.delivery ? <>
            <p className="font-semibold">{order.delivery.scheduledFor
              ?  "Scheduled arrival · " + new Date(order.delivery.scheduledFor).toLocaleString(undefined,
                { month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit", timeZoneName:"short" })
              : "As soon as possible"}</p>
            <p className="whitespace-pre-line">{order.delivery.address}</p>
            {order.delivery.zone && <p>Area · {order.delivery.zone}</p>}
            <a className="inline-flex min-h-11 items-center underline" href={"tel:"+order.delivery.phone}>{order.delivery.phone}</a>
            {order.delivery.instructions && <p className="whitespace-pre-line"><strong>Instructions</strong> · {order.delivery.instructions}</p>}
          </> : <p>{order.shippingAddress || "No delivery address"}</p>}
        </section>
        {order.checkoutCount > 1 && <p className="text-sm">Shared checkout #{order.checkoutId?.slice(-8)}</p>}
        <OrderCase order={order} chef={chef} refresh={refetch}/>
        {pending && !chef && <p className="text-sm">Cancel before the chef accepts. Paid cancellations request a full refund. Unpaid shared checkouts cancel together.</p>}
        {active && payment === "unpaid" && <p>Awaiting payment{order.holdUntil && " · Reserved until "+date(order.holdUntil)}</p>}
        {payment === "cash_due" && <p className="font-semibold">{chef ? "Collect " : "Pay "}{money(order.totalPrice)} in cash on delivery.</p>}
        {pending && ["cash_due", "paid"].includes(payment) && <p>Awaiting chef acceptance</p>}
        {payment === "refund_failed" && <p role="alert">Refund failed. Contact support with your order ID {order._id}.</p>}
        <div className="flex flex-wrap items-center gap-3">
          {!chef && <>
            <Link className={secondary + " inline-flex items-center"} to={"/dashboard/messages?order=" + order._id}>Message chef</Link>
            <Link className={secondary + " inline-flex items-center"} to={"/dashboard/support?order=" + order._id}>Get help</Link>
          </>}
          {!chef && active && payment === "unpaid" && action("pay", order.checkoutCount > 1 ? "Pay all " + money(order.checkoutTotal) : order.payment.checkoutSessionId ? "Resume payment" : "Pay now")}
          {!chef && pending && payment === "unpaid" && action("recover","Check payment status",secondary)}
          {!chef && ["paid","refunded","refund_pending","refund_failed"].includes(payment) &&
            <ReceiptButton orderId={order.checkoutId || order._id}/>}
          {chef && active && ["paid","cash_due"].includes(payment) && action(stages[index + 1], payment === "cash_due" && index === 3 ? "Confirm cash & delivery" : actions[index])}
          {pending && !(chef && order.checkoutCount > 1 && payment === "unpaid") && action("cancelled", chef ? "Decline order" : order.checkoutCount > 1 && payment === "unpaid" ? "Cancel all" : "Cancel order", secondary)}
          {payment === "refund_pending" && order.status==="cancelled" && action("cancelled", "Check refund", secondary)}
          {!chef && (index===4 || order.status==="cancelled") && (order.items || [order]).map(item=>item.mealId &&
            <Link key={item.mealId} className={secondary+" inline-flex items-center"} to={"/meal/"+item.mealId}>
              Order again{order.items?.length>1 ? " · "+item.mealName : ""}
            </Link>)}
        </div>
      </article>;
    })}
  </section>;
}
