import { useState } from "react";
import Swal from "sweetalert2";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { money } from "./useOverview";

const field="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-gray-400 bg-white p-3 text-base font-normal text-gray-950 dark:bg-gray-900 dark:text-white";
const button="min-h-11 rounded-xl bg-orange-700 px-4 py-2 font-bold text-white hover:bg-orange-800 disabled:opacity-50";
const reasons=["Missing items","Incorrect meal","Quality issue","Delivery issue","Billing issue","Other"];
const date=at=>new Date(at).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});

export default function OrderCase({order,chef=false,admin=false,refresh}){
  const api=useAxiosSecure();
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const d=order.dispute;
  const cash=order.payment?.method==="cod";
  const pending=d?.state==="approved" && order.payment.status==="refund_pending";
  const amount=money(order.totalPrice);
  if(!d && (chef || order.status!=="delivered" || order.payment?.status!=="paid"))return null;
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    const action=values.action;
    setError("");
    if(admin && action!=="sync"){
      const warning=action==="approved" ? (cash?"The cash return must be completed offline.":"This requests a Stripe refund for this kitchen order.") :
        action==="cashReturned"?"Confirm only if the customer already received the cash. This records the return without moving money.":"The case will close without a refund.";
      const result=await Swal.fire({title:action==="approved"?"Approve "+amount+" refund?":action==="cashReturned"?"Record "+amount+" returned?":"Close this case?",
        text:warning,showCancelButton:true,confirmButtonText:"Confirm",confirmButtonColor:"#c2410c"});
      if(!result.isConfirmed)return;
    }
    setBusy(true);
    try {
      await api.post("/disputes/"+order._id+(admin?"/resolve":chef?"/reply":""),
        admin?{...values,amount:order.totalPrice,replyAt:d.reply?.at}:values);
    } catch(err){setError(err.response?.data?.message || "Could not confirm the update. Check the latest case before retrying.");}
    finally{await refresh();setBusy(false);}
  }
  const note=label=><label className="block font-semibold">{label}
    <textarea name={d?"note":"details"} rows={3} minLength={5} maxLength={1200} required className={field}/>
    <span className="block text-xs font-normal">Visible to the customer, chef and administrators. Leave out passwords and payment details.</span>
  </label>;
  if(!d)return <details className="rounded-2xl border border-gray-300 px-4 dark:border-gray-600">
    <summary className="cursor-pointer py-3 font-bold">Report an issue or request a refund</summary>
    <form className="space-y-4 pb-4 text-sm" onSubmit={submit}>
      <p>One case per kitchen order. An admin reviews your request before any refund.</p>
      <label className="block font-semibold">Issue
        <select className={field} name="reason">{reasons.map(reason=><option key={reason}>{reason}</option>)}</select>
      </label>
      <label className="block font-semibold">What would you like?
        <select className={field} name="request"><option value="review">Review my order</option><option value="refund">Full refund · {amount}</option></select>
      </label>
      {note("What happened?")}
      {error && <p role="alert">{error}</p>}
      <button className={button} disabled={busy}>Submit case</button>
    </form>
  </details>;
  return <section className="min-w-0 space-y-3 rounded-2xl bg-orange-50 p-4 text-sm text-gray-950 dark:bg-gray-950 dark:text-gray-100 [overflow-wrap:anywhere]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-bold">{d.request==="refund"?"Refund request":"Order dispute"} · {d.reason}</h3>
      <span className="rounded-full bg-white px-3 py-1 font-semibold capitalize text-orange-900">{d.state==="approved"?"Refund approved":d.state}</span>
    </div>
    {[[d.createdAt,"Customer",d.details],[d.reply?.at,"Chef",d.reply?.note],[d.decision?.at,"Admin decision",d.decision?.note],
      [d.cashReturned?.at,"Cash return recorded",d.cashReturned?.note]].map(([at,label,text])=>at&&<div key={label} className="border-l-2 border-orange-400 pl-3">
        <p className="text-xs"><strong>{label}</strong> · {date(at)}</p><p className="mt-1 whitespace-pre-wrap">{text}</p>
      </div>)}
    {pending && <p>{cash?"Awaiting confirmation of an offline cash return.":"Waiting for Stripe to confirm the refund."}</p>}
    {order.payment.status==="refunded" && <p className="font-bold">Refund completed · {amount}</p>}
    {error && <p role="alert">{error}</p>}
    {chef && d.state==="open" && !d.reply && <form onSubmit={submit} className="space-y-3">
      {note("Your response")}<button className={button} disabled={busy}>Send one response</button>
    </form>}
    {admin && d.state==="open" && <form key={d.reply?.at || "initial"} className="space-y-3" onSubmit={submit}>
      <label className="block font-bold">Decision
        <select name="action" className={field} defaultValue="" required>
          <option value="" disabled>Choose a resolution</option>
          <option value="approved" disabled={!order.payment.refundable}>Approve full refund · {amount}</option>
          <option value="resolved">Resolve without refund</option>
          <option value="declined">Decline request</option>
        </select>
      </label>
      {!order.payment.refundable && <p>Payment reference unavailable. Investigate manually before closing.</p>}
      {note("Explain your decision")}<button className={button} disabled={busy}>Review decision</button>
    </form>}
    {admin && pending && <form key="settle" onSubmit={submit} className="space-y-3">
      <input type="hidden" name="action" value={cash?"cashReturned":"sync"}/>
      {cash && note("How was the cash returned?")}
      <button className={button} disabled={busy}>{cash?"Record cash return":"Check Stripe refund"}</button>
    </form>}
  </section>;
}
