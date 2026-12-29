import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

const date = t => new Date(t).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
const time = t => new Date(t).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function useKitchen(path) {
  return useQuery({
    queryKey:["kitchens",path], enabled:!!path, staleTime:20000, refetchInterval:30000,retry:1,
    queryFn:async({signal})=>(await axios.get(import.meta.env.VITE_SERVER_URL+"/kitchens/"+path,{signal})).data,
  });
}

export function Availability({id}) {
  const {data}=useKitchen(id && "availability");
  const row=data?.find(k=>k.id===id);
  if (!row) return null;
  if (row.status==="Flexible") return <span className="mt-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Flexible delivery</span>;
  return <span className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
    <span className={"rounded-full px-2.5 py-1 "+(row.status==="Open now"?"bg-emerald-100 text-emerald-950":"bg-amber-100 text-amber-950")}>{row.status}</span>
    <span>{row.next ? "Next · "+date(row.next)+" at "+time(row.next) : "No slots in the next 7 days"}</span>
  </span>;
}

export function DeliverySlots({meals,children}) {
  const ids=meals.map(m=>m?._id).filter(Boolean).sort().join(",");
  const query=useKitchen(ids && "slots?meals="+ids);
  const [day,setDay]=useState("");
  const [choice,setChoice]=useState("");
  if (!query.isError && query.data?.slots===null) return children;
  const slots=query.isError ? [] : query.data?.slots || [];
  const dates=[...new Set(slots.map(date))];
  const selected=dates.includes(day)?day:dates[0];
  const field="mt-2 block w-full min-w-0 rounded-xl border border-gray-400 bg-white px-2 py-3 text-base text-gray-950 dark:bg-gray-900 dark:text-white";
  return <fieldset className="min-w-0 space-y-3 rounded-2xl border border-orange-300 p-4 text-sm">
    <legend className="px-1 font-bold">Delivery slot</legend>
    {slots.length>0 ? <>
      <p>Available across your kitchens for the next seven days. Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}.</p>
      <label className="block font-semibold">Day
        <select className={field} value={selected} onChange={e=>{setDay(e.target.value);setChoice("");}}>
          {dates.map(d=><option key={d}>{d}</option>)}
        </select>
      </label>
    </> : <p role="status">{query.isPending?"Checking kitchens…":query.isError?"Could not check kitchen hours.":"No shared slots in the next seven days. Try another kitchen or order separately."}</p>}
    <label className="block font-semibold">Arrival time
      <select className={field} name="scheduledFor" required value={slots.includes(choice)?choice:""} onChange={e=>setChoice(e.target.value)}>
        <option value="">Choose a time</option>
        {slots.filter(t=>date(t)===selected).map(t=><option key={t} value={t}>{time(t)}</option>)}
      </select>
    </label>
    {choice && !slots.includes(choice) && <p role="alert">That slot is no longer available. Choose another.</p>}
    <button type="button" className="min-h-11 font-bold underline" onClick={()=>query.refetch()}>Refresh slots</button>
  </fieldset>;
}
