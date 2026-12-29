import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useTitle from "../../Hooks/useTitle";
import { useOverview } from "./useOverview";

const panel="min-w-0 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-900";
const field="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-gray-400 bg-white p-2 text-base font-normal dark:bg-gray-900";
const action="min-h-11 rounded-xl bg-orange-700 px-4 py-2 font-bold text-white disabled:opacity-50";
const weekdays=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const times=Array.from({length:49},(_,i)=>String(Math.floor(i/2)).padStart(2,"0")+(i%2?":30":":00"));
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
const stamp=(at,timeZone=zone)=>new Date(at).toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short",timeZone});

function Editor({data,refresh}) {
  const api=useAxiosSecure();
  const cache=useQueryClient();
  const [form,setForm]=useState(()=>data.schedule || {enabled:false,paused:false,capacity:5,lead:60,zone,days:weekdays.map(()=>[18,36]),holidays:[]});
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [holiday,setHoliday]=useState("");
  function change(patch){setForm({...form,...patch});setMessage("");}
  function hours(i,value){change({days:form.days.map((d,j)=>j===i?value:d)});}
  async function save(e){
    e.preventDefault();
    if(form.days.some(d=>d && d[0]>=d[1])) return setMessage("Closing time must follow opening time.");
    setBusy(true);
    try {
      await api.put("/kitchens/mine",{...form,capacity:Number(form.capacity),lead:Number(form.lead)});
      setMessage("Kitchen settings saved.");
      cache.invalidateQueries({queryKey:["kitchens"]});
      cache.invalidateQueries({queryKey:["menu"]});
      await refresh();
    } catch(err){setMessage(err.response?.data?.message || "Could not save. Try again.");}
    finally{setBusy(false);}
  }
  return <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <form onSubmit={save} className={panel}>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5 shrink-0 accent-orange-700" checked={form.enabled} onChange={e=>change({enabled:e.target.checked})}/>Use scheduled slots</label>
        <p className="text-sm">{form.enabled?"Customers can preorder for the next seven days. Existing reservations stay in place.":"Flexible delivery is active when scheduling is off. Hours, pauses and limits only apply when enabled."}</p>
        {form.enabled && <>
          <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5 shrink-0 accent-orange-700" checked={form.paused} onChange={e=>change({paused:e.target.checked})}/>Pause all new orders</label>
          <label className="block font-semibold">Kitchen time zone
            <select className={field} value={form.zone} onChange={e=>change({zone:e.target.value})}>
              {[...new Set([form.zone,zone,"UTC",...(Intl.supportedValuesOf?.("timeZone")||[])])].map(z=><option key={z}>{z}</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {[["capacity","Orders per half hour",1,500],["lead","Lead time (minutes)",30,360]].map(([key,label,min,max])=>
              <label key={key} className="font-semibold">{label}<input className={field} type="number" min={min} max={max} required value={form[key]} onChange={e=>change({[key]:e.target.value})}/></label>)}
          </div>
          <h2 className="text-lg font-bold">Weekly delivery hours</h2>
          <p className="text-sm">The last arrival is 30 minutes before closing. Uncheck a day to close.</p>
          {weekdays.map((day,i)=><div key={day} className="grid items-center gap-2 border-t border-gray-300 pt-2 sm:grid-cols-[8rem_1fr]">
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-orange-700" checked={!!form.days[i]} onChange={e=>hours(i,e.target.checked?[18,36]:null)}/>{day}</label>
            {form.days[i]?<div className="grid grid-cols-2 gap-2">{["Open","Close"].map((label,j)=><label key={label} className="text-xs">{label}
              <select className={field} aria-label={day+" "+label} value={form.days[i][j]} onChange={e=>hours(i,form.days[i].map((v,n)=>n===j?Number(e.target.value):v))}>
                {times.map((t,n)=>(j?n>0:n<48)&&<option key={t} value={n}>{t}</option>)}
              </select></label>)}</div>:<span>Closed</span>}
          </div>)}
          <label className="block font-semibold">Extra closed dates<input type="date" className={field} value={holiday} onChange={e=>setHoliday(e.target.value)}/></label>
          <button type="button" className="min-h-11 font-bold underline" disabled={!holiday||form.holidays.length>=60} onClick={()=>{change({holidays:[...new Set([...form.holidays,holiday])].sort()});setHoliday("");}}>Add closed date</button>
          <div className="flex flex-wrap gap-2">{form.holidays.map(d=><button key={d} type="button" className="min-h-11 rounded-xl border px-3" aria-label={"Remove "+d} onClick={()=>change({holidays:form.holidays.filter(x=>x!==d)})}>{d} ×</button>)}</div>
        </>}
        <button className={action}>{busy?"Saving…":"Save schedule"}</button>
        <p role="status">{message}</p>
      </fieldset>
    </form>
    <aside className={panel}>
      <p className="font-semibold text-orange-800 dark:text-orange-300">Live · {data.status}</p>
      <h2 className="my-3 text-xl font-bold">Next seven days</h2>
      {!data.bookings.length && <p>No upcoming scheduled orders.</p>}
      {data.bookings.map(([at,n])=><div key={at} className="border-t border-gray-300 py-3 text-sm">
        <p>{stamp(at,data.schedule?.zone)}</p><strong>{n}{data.schedule?.enabled?" / "+data.schedule.capacity:""} booked</strong>
      </div>)}
    </aside>
  </div>;
}

export default function Kitchens({admin=false}){
  const title=admin?"Kitchen activity":"Kitchen schedule";
  useTitle(title);
  const {data,isError,refetch}=useOverview(admin?"/kitchens/admin":"/kitchens/mine");
  return <section className="mx-auto max-w-6xl space-y-5 text-gray-950 dark:text-white [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
      <button className="min-h-11 underline" onClick={()=>refetch()}>Refresh</button></header>
    {isError && <p role="alert">Kitchen information could not be updated.</p>}
    {!data ? !isError && <p role="status">Loading kitchens…</p> : !admin ? <Editor data={data} refresh={refetch}/> :
      <><p>{data.length} active chefs · {data.reduce((n,k)=>n+k.late,0)} overdue deliveries</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.map(k=><article className={panel} key={k.id}>
          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-950">{k.status}</span>
          <h2 className="my-3 text-xl font-bold">{k.name || "Local chef"}</h2>
          <p>{k.booked} scheduled in the next seven days</p>
          {k.capacity && <p>{k.capacity} orders per half hour</p>}
          {k.next && <p>Next · {stamp(k.next)}</p>}
          {!!k.late && <p className="mt-3 font-bold text-red-700 dark:text-red-300">{k.late} overdue</p>}
        </article>)}</div></>}
  </section>;
}
