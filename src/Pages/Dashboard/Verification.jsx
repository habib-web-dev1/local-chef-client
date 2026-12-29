import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaShieldAlt } from "react-icons/fa";
import useTitle from "../../Hooks/useTitle";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { useOverview } from "./useOverview";

const card="min-w-0 space-y-4 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-900";
const field="mt-2 block min-h-11 w-full min-w-0 rounded-xl border border-gray-400 bg-white p-3 text-base font-normal dark:bg-gray-900";
const button="min-h-11 rounded-xl bg-orange-700 px-5 py-2 font-bold text-white hover:bg-orange-800 disabled:opacity-50";
const secondary="min-h-11 rounded-xl border border-gray-400 px-4 py-2 font-semibold disabled:opacity-50";
const types={"food-safety":"Food safety certificate","kitchen-permit":"Kitchen permit"};
const labels={pending:"Under review",approved:"Verified",rejected:"Changes needed",revoked:"Revoked",expired:"Expired",renamed:"Name changed"};
const date=at=>new Date(at).toLocaleDateString(undefined,{dateStyle:"medium",timeZone:"UTC"})+" UTC";

function useAction(refresh){
  const api=useAxiosSecure();
  const cache=useQueryClient();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function run(config){
    setBusy(true);setError("");
    try{
      await api.request(config);
      cache.invalidateQueries({predicate:q=>q.queryKey[0]!=="overview"});
    }catch(e){setError(e.response?.data?.message || "Could not confirm this change. Check the current status before retrying.");}
    finally{await refresh();setBusy(false);}
  }
  return {busy,error,run,setError};
}

function Summary({row}){
  return <>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">{row.name}</h2>
      <span className={"rounded-full px-3 py-1 text-sm font-bold "+(row.state==="approved"?"bg-emerald-100 text-emerald-950":"bg-orange-100 text-orange-950")}>{labels[row.state]}</span>
    </header>
    <p>{types[row.type]} · Submitted {date(row.submittedAt)}</p>
    {row.note && <p className="whitespace-pre-wrap rounded-xl bg-gray-100 p-3 dark:bg-gray-800"><strong>Review note · </strong>{row.note}</p>}
    {row.validUntil && <p>Credential expiry · {date(row.validUntil)}</p>}
    {row.purgeAt && <p>Pending image expires on {date(row.purgeAt)}.</p>}
  </>;
}

function Application({row,refresh}){
  const {busy,error,run,setError}=useAction(refresh);
  const [withdraw,setWithdraw]=useState(false);
  function submit(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    const file=form.get("image");
    if(!["image/jpeg","image/png"].includes(file.type)||file.size>3145728)
      return setError("Choose a JPEG or PNG file up to 3 MB.");
    run({method:"post",url:"/verification/mine/"+form.get("type"),data:file,headers:{"Content-Type":file.type}});
  }
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <div className={card}>
      {row && <Summary row={row}/>}
      {row?.state==="pending" ? <>
        <p>We’ll notify you when an administrator reviews your document.</p>
        {withdraw?<div className="flex flex-wrap gap-2">
          <button className={button} disabled={busy} onClick={()=>run({method:"delete",url:"/verification/mine/"+row.id})}>Withdraw and delete image</button>
          <button className={secondary} onClick={()=>setWithdraw(false)}>Keep application</button>
        </div>:<button className={secondary} onClick={()=>setWithdraw(true)}>Withdraw application</button>}
      </>:row?.state==="approved"?<p>Your verified chef badge appears on your kitchen and meal listings while this name and credential are current.</p>:
      <form className="min-w-0 space-y-5" onSubmit={submit}>
        <h2 className="text-xl font-bold">{row?"Submit a new document":"Apply for a verified badge"}</h2>
        {row?.state==="renamed" && <p>Restore the reviewed name or apply again with your current kitchen name.</p>}
        <label className="block font-semibold">Document type
          <select className={field} name="type">{Object.entries(types).map(([key,text])=><option value={key} key={key}>{text}</option>)}</select>
        </label>
        <label className="block font-semibold">Document image
          <input className={field+" file:mr-2 file:font-semibold"} type="file" name="image" required accept="image/jpeg,image/png"/>
        </label>
        <p className="text-sm">JPEG or PNG up to 3 MB, at least 200 pixels per side and up to 20 megapixels.</p>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" required className="size-5 shrink-0 accent-orange-700"/>I have permission to submit this document for private admin review.</label>
        <button className={button} disabled={busy}>{busy?"Submitting…":"Submit for review"}</button>
      </form>}
      {error&&<p role="alert">{error}</p>}
    </div>
    <aside className={card}>
      <FaShieldAlt className="text-3xl text-emerald-700 dark:text-emerald-300"/>
      <h2 className="text-xl font-bold">Before you submit</h2>
      <ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed">
        <li>Keep the kitchen name, issuer and validity dates readable. Cover unrelated identifiers, addresses and signatures.</li>
        <li>Never send a passport, national ID or payment information.</li>
        <li>Only admins can open the submitted image. We remove it after review or withdrawal. Pending images expire after 30 days.</li>
        <li>Verification is optional. You can continue managing your menu and orders.</li>
      </ul>
    </aside>
  </div>;
}

function Review({row,refresh}){
  const api=useAxiosSecure();
  const {busy,error,run,setError}=useAction(refresh);
  const [url,setUrl]=useState("");
  const [loading,setLoading]=useState(false);
  const [decision,setDecision]=useState("");
  const pending=row.state==="pending";
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  async function open(){
    setLoading(true);setError("");
    try{
      const {data}=await api.get("/verification/"+row.id+"/document",{responseType:"blob"});
      if(data.type!=="image/jpeg")throw new Error();
      setUrl(URL.createObjectURL(data));
    }catch{setError("Image unavailable. Refresh the review queue.");}
    finally{setLoading(false);}
  }
  function decide(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    run({method:"patch",url:"/verification/"+row.id,data:{state:pending?decision:"revoked",until:form.get("until"),note:form.get("note")}});
  }
  return <article className={card}>
    <Summary row={row}/>
    {pending && <button className={secondary} disabled={loading} onClick={()=>url?setUrl(""):open()}>{loading?"Opening…":url?"Hide private document":"Review private document"}</button>}
    {url && <div className="space-y-3">
      <img src={url} className="mx-auto max-h-[70vh] max-w-full rounded-xl object-contain" alt="Submitted kitchen credential" />
      <p className="text-sm">Check the kitchen name, issuer and validity. Request a clearer image if anything is uncertain. Keep the review note free of document numbers.</p>
    </div>}
    {(url||row.state==="approved")&&<form onSubmit={decide} className="space-y-4">
      {pending&&<label className="block font-semibold">Review outcome
        <select className={field} required value={decision} onChange={e=>setDecision(e.target.value)}>
          <option value="">Choose an outcome</option><option value="approved">Approve badge</option><option value="rejected">Request changes</option>
        </select>
      </label>}
      {decision==="approved"&&<label className="block font-semibold">Valid through (UTC)
        <input type="date" name="until" className={field} required/>
        <span className="text-sm font-normal">Use the earlier of the credential expiry and one year from today.</span>
      </label>}
      <label className="block font-semibold">Note to chef<textarea required minLength={5} maxLength={500} name="note" className={field}/></label>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" required className="size-5 shrink-0 accent-orange-700"/>{pending?"I reviewed this document. Saving removes the image.":"Remove this chef’s badge and notify them."}</label>
      <button className={button} disabled={busy}>{pending?"Save decision":"Revoke badge"}</button>
    </form>}
    {error&&<p role="alert">{error}</p>}
  </article>;
}

export default function Verification({admin=false}){
  const title=admin?"Credential reviews":"Chef verification";
  useTitle(title);
  const {data,isPending,isError,refetch}=useOverview(admin?"/verification":"/verification/mine");
  const [filter,setFilter]=useState("pending");
  const rows=admin&&data?data.filter(row=>filter==="all"||row.state===filter):[];
  return <section className="mx-auto max-w-5xl space-y-5 text-gray-950 dark:text-white [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
      <button className={secondary} onClick={()=>refetch()}>Refresh</button>
    </header>
    {isPending?<p role="status">Loading verification…</p>:isError?<p role="alert">Could not load verification. Please refresh.</p>:admin?<>
      <div className="flex flex-wrap gap-2">{[["pending","Pending"],["approved","Approved"],["all","All"]].map(([key,text])=>
        <button key={key} aria-pressed={filter===key} className={filter===key?button:secondary} onClick={()=>setFilter(key)}>{text} ({key==="all"?data.length:data.filter(row=>row.state===key).length})</button>)}</div>
      {!rows.length&&<p className={card}>No applications in this view.</p>}
      {rows.map(row=><Review key={row.id+row.state} row={row} refresh={refetch}/>)}
    </>:<Application key={data?.id||"start"} row={data} refresh={refetch}/>}
  </section>;
}
