import {useState} from "react";
import useTitle from "../../Hooks/useTitle";
import {money,useOverview} from "./useOverview";
import OrderCase from "./OrderCase";

export default function Disputes(){
  useTitle("Order disputes");
  const {data=[],isPending,isError,refetch}=useOverview("/disputes");
  const [tab,setTab]=useState("Open");
  const [query,setQuery]=useState("");
  const groups={
    Open:data.filter(o=>o.dispute.state==="open"),
    Refunds:data.filter(o=>["refund_pending","refund_failed"].includes(o.payment.status)),
    Closed:data.filter(o=>["resolved","declined"].includes(o.dispute.state)||o.payment.status==="refunded"),
    All:data,
  };
  const rows=groups[tab].filter(o=>[o._id,o.chefName,o.mealName,o.userName,o.dispute.reason].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="mx-auto max-w-5xl space-y-5 text-gray-950 dark:text-white [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black sm:text-3xl">Order disputes</h1>
      <button className="min-h-11 underline" onClick={()=>refetch()}>Refresh</button>
    </header>
    <div className="flex flex-wrap gap-2">
      {Object.entries(groups).map(([name,items])=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}
        className="min-h-11 rounded-full border border-gray-300 px-4 font-semibold aria-pressed:bg-orange-700 aria-pressed:text-white">{name} ({items.length})</button>)}
    </div>
    <input type="search" aria-label="Search cases" placeholder="Order ID, chef, meal or issue" value={query} onChange={e=>setQuery(e.target.value)}
      className="w-full min-w-0 rounded-xl border border-gray-400 p-3 dark:bg-gray-900"/>
    {isError?<p role="alert">Could not refresh cases. Try again before making a decision.</p>:isPending?<p role="status">Loading cases…</p>:!rows.length&&<p>No matching cases.</p>}
    {rows.map(o=><article key={o._id} className="space-y-4 rounded-3xl border border-gray-300 p-3 dark:border-gray-700 sm:p-6">
      <div className="flex flex-wrap justify-between gap-3">
        <div><p className="text-sm">#{o._id.slice(-8)} · {o.userName} · {o.chefName}</p><h2 className="text-lg font-bold">{o.mealName}</h2></div>
        <p className="font-bold">{money(o.totalPrice)} · {o.payment.method==="cod"?"Cash":o.payment.method==="stripe"?"Stripe":"Legacy"} · {o.payment.status.replaceAll("_"," ")}</p>
      </div>
      {o.payment.status==="refund_failed" && <p role="alert">Refund failed. Check the payment provider before taking further action.</p>}
      <OrderCase admin order={o} refresh={refetch}/>
    </article>)}
  </section>;
}
