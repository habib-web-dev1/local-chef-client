import CheckoutRewards from "../Components/Shared/CheckoutRewards";
import DeliveryFields from "../Components/Shared/DeliveryFields";
import { readDelivery, sharedZones } from "../Components/Shared/delivery";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaMinus, FaPlus, FaTrash } from "react-icons/fa";
import useCart from "../Hooks/useCart";
import useAuth from "../Hooks/useAuth";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import useTitle from "../Hooks/useTitle";
import { money } from "./Dashboard/useOverview";
import { MealPrice } from "../Components/Shared/MealOptions";

const panel = "rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-900";
const control = "grid size-11 place-items-center rounded-xl bg-gray-100 hover:bg-orange-100 disabled:opacity-40 dark:bg-gray-800 dark:hover:bg-gray-700";
const button = "flex w-full justify-center rounded-xl bg-orange-700 p-4 font-bold text-white hover:bg-orange-800 disabled:opacity-50";
const cents = n => Math.round(n * 100);

export default function Cart({ directId }) {
  useTitle(directId ? "Checkout" : "Shopping cart");
  const cart = useCart();
  const [direct, setDirect] = useState(() => ({
    items: [{mealId:directId,quantity:1}], requestId:crypto.randomUUID().replaceAll("-","").slice(0,24),
  }));
  const { items, requestId } = directId ? direct : cart;
  const syncing = !directId && (cart.syncing || cart.failed);
  function setQuantity(mealId, quantity) {
    if (directId) setDirect({items:[{mealId,quantity}],requestId:crypto.randomUUID().replaceAll("-","").slice(0,24)});
    else cart.setQuantity(mealId,quantity);
  }
  const { user, loading } = useAuth();
  const [method, setMethod] = useState("stripe");
  const cash = method === "cod";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const api = useAxiosSecure();
  const cache = useQueryClient();
  const queries = useQueries({ queries: items.map(({ mealId }) => ({
    queryKey: ["cartMeal", mealId], retry: 1, refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => (await api.get("/meals/" + mealId, { signal })).data,
  })) });
  const groups = new Map();
  let subtotal = 0, savings = 0, blocked = false;
  const lines = items.map(({ mealId, quantity }, index) => {
    const { data: meal, isError, isPending } = queries[index];
    const available = !isError && meal?.chef?.uid && (!meal.status || meal.status === "available") &&
      Number.isFinite(meal.price) && (meal.stock == null || meal.stock >= quantity);
    if (!available) blocked = true;
    if (meal && !isError) {
      const key = meal.chef?.uid;
      const fee = cents(meal.deliveryFee ?? 0);
      groups.set(key, { subtotal: (groups.get(key)?.subtotal || 0) + cents(meal.price) * quantity, name: meal.chef?.name || "Local chef", fee: Math.max(groups.get(key)?.fee || 0, fee) });
      subtotal += cents(meal.price) * quantity;
      savings += (cents(meal.listPrice ?? meal.price) - cents(meal.price)) * quantity;
    }
    return { meal, quantity, mealId, available, isPending, isError };
  });
  const delivery = [...groups.values()].reduce((sum, g) => sum + g.fee, 0);
  const [draft, setDraft] = useState({ coupon: "", referral: "" });
  const [rewards, setRewards] = useState({ coupon: "", referral: "", redeem: false });
  const dirty = draft.coupon !== rewards.coupon || draft.referral !== rewards.referral;
  const quoteItems = items.map(({mealId, quantity}) => ({mealId, quantity}));
  const preview = useQuery({
    queryKey: ["reward-quote", user?.uid, quoteItems, method, subtotal, delivery, rewards],
    enabled: !!user && !!items.length && !blocked && !busy,
    retry: false, gcTime: 0, refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => (await api.post("/rewards/quote", {
      paymentMethod: method, items: quoteItems, rewards,
    }, { signal })).data,
  });
  const ready = !dirty && !!preview.data && !preview.isFetching && !preview.isError;
  const total = user ? preview.data?.total : (subtotal + delivery) / 100;

  async function checkout(event) {
    event.preventDefault();
    if (!user || !ready || blocked || busy || syncing) return;
    const form = new FormData(event.currentTarget);
    if (!form.get("address")?.trim()) return setError("Enter a delivery address.");
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/orders", {
        rewards, paymentMethod: method, requestId, syncedCart: !directId, expectedTotal: total, delivery: readDelivery(form),
        items: lines.map(({ mealId, meal, quantity }) => ({
          mealId, quantity, price: meal.price, deliveryFee: meal.deliveryFee ?? 0, chefUid: meal.chef.uid,
        })),
      });
      cache.invalidateQueries();
      if (cash) return navigate("/dashboard/my-orders?cash=1&focus=" + data.order._id, { replace: true });
      try {
        const session = await api.post("/payment/create-checkout-session", { orderId: data.order._id });
        if (!session.data.url) throw new Error();
        window.location.assign(session.data.url);
      } catch {
        navigate("/dashboard/my-orders?retry=true&focus="+data.order._id, { replace:true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Check My Orders before retrying.");
      cache.invalidateQueries({queryKey:["kitchens"]});
      await preview.refetch();
      if (!directId) await cart.refresh();
      await Promise.all(queries.map(q => q.refetch()));
      setBusy(false);
    }
  }

  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 text-gray-950 dark:text-white sm:px-8 [overflow-wrap:anywhere]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-black sm:text-4xl">{directId ? "Checkout" : "Your cart"}</h1>
      <Link className="py-3 font-bold text-orange-800 underline dark:text-orange-300" to="/meals">Browse meals</Link>
    </div>
    {!directId && user && <div className="text-sm" role="status">
      {cart.failed ? <>Cart sync failed. <button className="underline" onClick={()=>cart.refresh()}>Retry</button></> :
        cart.syncing ? "Syncing cart..." : "Saved to your account · Syncs every 15 seconds"}
      {cart.overflow && <p>Some items exceeded the cart limit and are saved on this device. Free up space and <button className="underline" disabled={syncing} onClick={cart.restore}>restore items</button>.</p>}
    </div>}
    {busy && <p role="status">{cash ? "Placing order..." : "Opening Stripe Checkout..."}</p>}
    {!items.length ? !busy && !syncing && <section className={panel}><h2 className="text-xl font-bold">Your cart is empty</h2>
      <p className="mt-2">Add dishes from the menu to start your order.</p></section> :
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="min-w-0 space-y-4" aria-label="Cart items">
        {lines.map(({ meal, mealId, quantity, available, isPending, isError }, index) => (
          <article key={mealId} className={panel}>
            <div className="flex flex-wrap items-center gap-4">
              {meal?.foodImage && <img className="size-20 rounded-2xl object-cover sm:size-24" src={meal.foodImage} alt="" />}
              <div className="min-w-0 flex-1 basis-36">
                <p className="text-sm opacity-75">{meal?.chef?.name}</p>
                <h2 className="my-1 text-lg font-bold">{meal ? <Link to={"/meal/" + mealId}>{meal.foodName}</Link> : isPending ? "Checking availability..." : "Meal unavailable"}</h2>
                {meal && <MealPrice meal={meal} />}
                {!!meal?.deliveryZones?.length && <p className="mt-2 text-sm [overflow-wrap:anywhere]">Delivery areas · {meal.deliveryZones.join(", ")}</p>}
              </div>
              {!directId && <button type="button" className={control} disabled={busy || syncing} aria-label={"Remove " + (meal?.foodName || "meal")} onClick={() => setQuantity(mealId, 0)}><FaTrash /></button>}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <button className={control} aria-label={"Decrease " + meal?.foodName} disabled={busy || syncing || quantity <= 1} onClick={() => setQuantity(mealId, quantity - 1)}><FaMinus /></button>
                <strong>{quantity}</strong>
                <button className={control} aria-label={"Increase " + meal?.foodName} disabled={busy || syncing || !available || quantity >= Math.min(99, meal?.stock ?? 99)} onClick={() => setQuantity(mealId, quantity + 1)}><FaPlus /></button>
              </div>
              {meal && <strong>{money(cents(meal.price) * quantity / 100)}</strong>}
            </div>
            {!available && !isPending && <p role="alert" className="mt-3 text-red-700 dark:text-red-300">
              {meal?.stock > 0 && meal.stock < quantity ? "Only " + meal.stock + " left. Reduce the quantity." : "Unavailable. Remove this item to continue."}
              {isError && <button className="ml-2 underline" onClick={() => queries[index].refetch()}>Retry</button>}
            </p>}
          </article>
        ))}
      </section>
      <form className={panel + " min-w-0 space-y-4"} onSubmit={checkout}>
        <h2 className="text-xl font-bold">Order summary</h2>
        {groups.size > 1 && <p className="text-sm font-semibold">{cash ? "Pay separately for" : "One payment for"} {groups.size} separate chef orders</p>}
        <div className="flex justify-between gap-2"><span>Meals</span>{money((subtotal + savings) / 100)}</div>
        {savings > 0 && <div className="flex justify-between gap-2 text-emerald-700 dark:text-emerald-300"><span>Discounts</span>-{money(savings / 100)}</div>}
        {[...groups].map(([uid, g]) => <div className="flex justify-between gap-2" key={uid}><span>Delivery / {g.name}</span>{money(g.fee / 100)}</div>)}
        <p className="text-sm opacity-75">Each chef delivers separately. Only the highest delivery fee per chef applies.</p>
        {user && !blocked && <CheckoutRewards cash={cash} query={preview} busy={busy} applied={rewards}
          apply={setRewards} draft={draft} setDraft={setDraft} />}
        <div aria-live="polite" className="flex justify-between gap-2 border-t border-gray-300 pt-4 text-xl font-bold"><span>Total</span>{blocked || (user && !ready) ? "Pending" : money(total)}</div>
        <fieldset disabled={busy} className="space-y-2">
          <legend className="mb-2 font-bold">Payment method</legend>
          {[["stripe", "Card via Stripe", "Test mode only. Stock is held for 15 minutes to start payment."],
            ["cod", "Cash on delivery", "Pay each kitchen separately when your food arrives."]].map(([id, label, hint]) =>
            <label key={id} className={"flex cursor-pointer items-start gap-3 rounded-2xl border p-3 " + (method === id ? "border-orange-600 bg-orange-50 dark:bg-orange-950/40" : "border-gray-300 dark:border-gray-600")}>
              <input className="mt-1 size-4 shrink-0 accent-orange-700" type="radio" name="payment" checked={method === id} onChange={() => {
                setMethod(id);
                setDraft({ coupon: draft.coupon, referral: "" });
                setRewards({ coupon: rewards.coupon, referral: "", redeem: false });
              }} />
              <span><strong>{label}</strong><span className="block text-sm opacity-80">{hint}</span></span>
            </label>)}
        {cash && ready && !blocked && groups.size > 1 && [...groups].map(([uid, group]) =>
            <p key={uid} className="flex justify-between gap-2 text-sm"><span>Pay {group.name}</span><strong>{money(preview.data.parts.find(p => p.chefUid === uid)?.total)}</strong></p>)}
        </fieldset>
        {user ? <>
          <DeliveryFields key={user.uid} meals={lines.map(line=>line.meal)}/>
          {error && <p role="alert">{error} <Link className="underline" to="/dashboard/my-orders">My Orders</Link></p>}
          <details className="text-sm">
            <summary className="cursor-pointer py-3 font-semibold">Cancel before chef acceptance · Refund policy</summary>
            <p>Unpaid shared checkouts cancel together. Paid cancellations request a full refund for that kitchen. After acceptance, contact support. After delivery, request a review or full refund in My orders. Cash returns are handled offline.</p>
          </details>
          <button disabled={!ready || blocked || syncing || busy || loading || sharedZones(lines.map(line=>line.meal))?.length===0} className={button}>{cash ? "Place cash order" : "Checkout with Stripe"}</button>
        </> : <Link className={button} state={{ from: { pathname: "/cart" } }} to="/login">Sign in to checkout</Link>}
      </form>
    </div>}
  </main>;
}
