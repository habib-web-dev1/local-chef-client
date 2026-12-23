import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaStar, FaThumbsUp } from "react-icons/fa";
import useAuth from "../../Hooks/useAuth";
import { api } from "../../Hooks/useAxiosSecure";
import ReviewPhotos from "./ReviewPhotos";

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 px-3 text-sm font-semibold hover:border-orange-500 disabled:opacity-50 dark:border-gray-600";
const field = button + " max-w-full bg-white dark:bg-gray-900";
const sorts = {
  "Newest": (a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  "Most helpful": (a,b) => b.helpfulCount - a.helpfulCount,
  "Highest rating": (a,b) => b.rating - a.rating,
  "Lowest rating": (a,b) => a.rating - b.rating,
};

function Gallery({ row, admin }) {
  const dialog = useRef(null);
  const [src,setSrc] = useState("");
  const path = "/reviews/" + row._id;
  const [error,setError] = useState(false);
  async function open(index, url) {
    setError(false);
    try {
      const image = row.hidden ? URL.createObjectURL((await api.get(path+"/preview/"+index,{responseType:"blob"})).data) : url;
      setSrc(image);
      dialog.current.showModal();
    } catch { setError(true); }
  }
  if (row.hidden && !admin) return null;
  return <div className="flex flex-wrap gap-2">
    {Array.from({length:row.photoCount}, (_,i) => {
      const url = api.defaults.baseURL + path + "/photos/" + i;
      return <button key={i} onClick={()=>open(i,url)} className="min-h-11 underline">
        {row.hidden ? "Preview photo " + (i+1) : <img alt={"Review photo " + (i+1)} className="size-20 rounded-xl object-cover" loading="lazy" src={url}/>}
      </button>;
    })}
    {error && <p role="alert">Could not load photo.</p>}
    <dialog aria-label="Review photo" ref={dialog} className="m-auto rounded-xl bg-gray-950 p-3 text-white backdrop:bg-black/70"
      onClose={()=>{ if(src.startsWith("blob:")) URL.revokeObjectURL(src); setSrc(""); }}>
      <button className={button} onClick={()=>dialog.current.close()}>Close</button>
      {src && <img className="mt-3 max-h-[72vh] max-w-[80vw] object-contain" alt="Review photo enlarged" src={src}/>}
    </dialog>
  </div>;
}

function Entry({ row:r, mode, voted, signedIn }) {
  const [editing,setEditing] = useState(false);
  const [photos,setPhotos] = useState([]);
  const [processing,setProcessing] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const cache = useQueryClient();
  const location = useLocation();
  const chef = mode === "chef";
  const admin = mode === "admin";
  const path = "/reviews/"+r._id;
  const suffix = chef ? "/reply" : "";
  function reset() { setEditing(false); setPhotos([]); setError(""); }
  async function change(url, data) {
    setBusy(true);
    setError("");
    try {
      if(data) await api.patch(path+url,data);
      else await api.delete(path+url);
      reset();
      await cache.invalidateQueries();
    } catch(err) {
      setError(err.response?.data?.message || "Unable to save. Refresh and try again.");
    } finally { setBusy(false); }
  }
  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = form.get("text").trim();
    if(!text) return setError("Please enter a message.");
    const replace = photos.length || form.has("clear");
    change(suffix,chef ? {text} : {rating:Number(form.get("rating")),comment:text,...(replace ? {photos} : {})});
  }
  return <article className="min-w-0 space-y-3 rounded-2xl border border-gray-200 bg-white p-4 [overflow-wrap:anywhere] sm:p-6 dark:border-gray-700 dark:bg-gray-800">
    <header className="flex flex-wrap items-center gap-2">
      <strong>{r.reviewerName}</strong>
      {r.verified && <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-900">Verified purchase</span>}
      <span className="inline-flex items-center gap-1 font-semibold"><FaStar className="text-amber-500"/>{r.rating}/5</span>
      {r.hidden && <strong className="text-red-600 dark:text-red-300">Hidden</strong>}
    </header>
    <div className="flex flex-wrap justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <span>{r.mealName}</span>
      {r.createdAt && <time>{new Date(r.createdAt).toLocaleDateString(undefined,{dateStyle:"medium"})}</time>}
    </div>
    <p className="whitespace-pre-wrap leading-relaxed">{r.comment}</p>
    {!!r.photoCount && <Gallery row={r} admin={admin}/>}
    {r.reply && <blockquote className="rounded-xl border-l-4 border-orange-500 bg-orange-50 p-4 dark:bg-gray-900">
      <strong>Chef reply{r.replyHidden && " (hidden)"}</strong>
      <p className="mt-1 whitespace-pre-wrap">{r.reply.text}</p>
    </blockquote>}
    <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-center gap-2">
      {mode === "public" ? signedIn ?
        <button className={button+" aria-pressed:bg-emerald-100 aria-pressed:text-emerald-900"} aria-pressed={!!voted} disabled={voted == null}
          onClick={()=>change("/helpful",{helpful:!voted})}><FaThumbsUp/> Helpful ({r.helpfulCount})</button>
        : <Link className={button} to="/login" state={{from:location.pathname+location.search}}>Sign in to vote ({r.helpfulCount})</Link>
        : <span className="mr-auto text-sm">{r.helpfulCount} found helpful</span>}
      {admin && ["review",...(r.reply ? ["reply"] : [])].map(target=>{
        const hidden = target==="review" ? r.hidden : r.replyHidden;
        const label = (hidden ? "Restore " : "Hide ")+target;
        return <button className={button} key={target} onClick={()=>window.confirm(label+"?") && change("/moderate",{target,hidden:!hidden})}>{label}</button>;
      })}
      {!editing && (mode==="mine" || (chef && !r.replyHidden)) && <>
        <button className={button} onClick={()=>setEditing(true)}>{chef ? r.reply ? "Edit reply" : "Reply" : "Edit review"}</button>
        {(!chef || r.reply) && <button className={button} onClick={()=>window.confirm("Delete this "+(chef?"reply":"review")+" permanently?") && change(suffix)}>Delete</button>}
      </>}
    </fieldset>
    {editing && <form onSubmit={save} className="grid min-w-0 gap-3">
      {!chef && <><select className={field} aria-label="Rating" name="rating" defaultValue={r.rating}>
        {[5,4,3,2,1].map(n=><option value={n} key={n}>{n}/5</option>)}</select>
        {!!r.photoCount && <label><input type="checkbox" name="clear"/> Remove existing photos (new uploads replace them)</label>}
        <ReviewPhotos {...{photos,setPhotos,busy:processing,setBusy:setProcessing}}/></>}
      <textarea aria-label={chef?"Chef reply":"Review"} className={field+" w-full py-2"} name="text" required maxLength={chef?1000:2000} rows={4} defaultValue={chef?r.reply?.text:r.comment}/>
      <div className="flex flex-wrap gap-2">
        <button className={button+" bg-orange-700 text-white"} disabled={busy||processing}>Save {chef?"reply":"review"}</button>
        <button className={button} type="button" disabled={busy||processing} onClick={reset}>Cancel</button>
      </div>
    </form>}
    {error && <p role="alert">{error}</p>}
  </article>;
}

export default function ReviewList({rows,mode="public"}) {
  const {user} = useAuth();
  const [sort,setSort] = useState("Newest");
  const [filter,setFilter] = useState("All reviews");
  const [limit,setLimit] = useState(6);
  const votes = useQuery({
    queryKey:["review-votes", user?.uid],
    enabled:!!user && mode==="public",
    queryFn:async()=> (await api.get("/reviews/votes")).data,
  });
  const filters = {
    "All reviews":()=>true,
    "Verified purchases":r=>r.verified,
    "With photos":r=>r.photoCount>0,
    ...(mode==="admin" ? {"Hidden content":r=>r.hidden||r.replyHidden} : {}),
    ...(mode==="chef" ? {"Awaiting reply":r=>!r.reply} : {}),
  };
  const list = rows.filter(filters[filter]).sort(sorts[sort]);
  return <div className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center gap-2 pt-3">
      <select aria-label="Filter reviews" className={field} value={filter} onChange={e=>{setFilter(e.target.value);setLimit(6);}}>
        {Object.keys(filters).map(key=><option key={key}>{key}</option>)}
      </select>
      <select aria-label="Sort reviews" className={field} value={sort} onChange={e=>{setSort(e.target.value);setLimit(6);}}>
        {Object.keys(sorts).map(key=><option key={key}>{key}</option>)}
      </select>
    </div>
    {votes.isError && mode==="public" && user && <button className={button} onClick={()=>votes.refetch()}>Retry loading votes</button>}
    {!list.length && <p role="status">No matching reviews.</p>}
    {list.slice(0,limit).map(row=><Entry key={row._id} row={row} mode={mode} signedIn={!!user} voted={votes.data?.includes(row._id)}/>)}
    {list.length>limit && <button className={button} onClick={()=>setLimit(limit+6)}>More reviews</button>}
  </div>;
}
