import PushSettings from "./PushSettings";
import { createElement, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaBell, FaCheck, FaClipboardList, FaCreditCard, FaStar, FaUtensils, FaUser, FaTimes, FaRegEnvelope } from "react-icons/fa";
import useAuth from "../../Hooks/useAuth";
import useTitle from "../../Hooks/useTitle";
import { api } from "../../Hooks/useAxiosSecure";

const center = "/dashboard/notifications";
const control = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-gray-100 focus-visible:outline-2 disabled:opacity-50 dark:hover:bg-gray-700";
const categories = {
  messages: ["Messages", FaRegEnvelope, "bg-emerald-100 text-emerald-800"],
  support: ["Support", FaRegEnvelope, "bg-sky-100 text-sky-800"],
  orders: ["Orders", FaClipboardList, "bg-orange-100 text-orange-800"],
  payments: ["Payments", FaCreditCard, "bg-emerald-100 text-emerald-800"],
  reviews: ["Reviews", FaStar, "bg-amber-100 text-amber-900"],
  stock: ["Stock", FaUtensils, "bg-indigo-100 text-indigo-800"],
  account: ["Account", FaUser, "bg-sky-100 text-sky-800"],
};

function useInbox(filter = "all", page = 1, preview = false) {
  const { user, dbUser } = useAuth();
  const cache = useQueryClient();
  const key = ["notifications", user?.uid, dbUser?.role];
  const query = useQuery({
    queryKey: [...key, filter, page, preview],
    enabled: !!user && !!dbUser,
    queryFn: async ({signal}) => (await api.get("/notifications", {
      params: { filter, page, preview: preview ? 1 : 0 }, signal,
    })).data,
    refetchInterval: 30000, staleTime: 10000, gcTime: 0, retry: 1,
  });
  const update = useMutation({
    mutationFn: ({ id, ...payload }) => api.patch("/notifications/" + id, payload),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  return { ...query, update, role: dbUser?.role };
}

function Messages({ inbox, close, compact = false }) {
  const { data, isError, refetch, update, role } = inbox;
  const navigate = useNavigate();
  const failed = isError || update.isError;
  async function open(item) {
    if (!item.read) {
      try { await update.mutateAsync({ id:item._id, action:"read" }); }
      catch { return; }
    }
    close?.();
    if (data.role && role !== data.role) window.location.assign(item.path);
    else navigate(item.path);
  }
  return <>
    {failed && <p className="p-3 text-sm" role="alert">
      {update.isError ? "Could not save the change." : "Could not refresh notifications."}
      <button className={control} onClick={()=>{update.reset();refetch();}}>Refresh</button>
    </p>}
    {inbox.isPending && <p className="p-5" role="status">Loading notifications...</p>}
    {!failed && data && !data.items.length && <div className="px-4 py-10 text-center">
      <FaBell aria-hidden className="mx-auto mb-3 text-2xl text-gray-400"/>
      <p className="font-semibold">No notifications here</p>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">New updates will appear automatically.</p>
    </div>}
    <ul className="divide-y divide-gray-200 dark:divide-gray-700">
      {data?.items.map(item=>{
        const [name,icon,colors] = categories[item.category] || categories.account;
        const toggle = item.read ? "Mark unread" : "Mark read";
        return <li key={item._id} className={"flex flex-wrap items-center gap-x-2 px-3 py-2 sm:px-5 " +
          (!item.read ? "bg-orange-50/70 dark:bg-orange-950/25" : "")}>
          <button className="flex min-w-0 flex-1 basis-64 items-start gap-3 rounded-xl py-2 text-left [overflow-wrap:anywhere]"
            disabled={update.isPending} onClick={()=>open(item)}>
            <span className={"grid size-9 shrink-0 place-items-center rounded-full "+colors}>{createElement(icon,{"aria-hidden":true})}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-bold">
                {!item.read && <span className="size-2 shrink-0 rounded-full bg-orange-600"><span className="sr-only">Unread</span></span>}
                {item.title}
              </span>
              <span className="mt-1 block text-sm text-gray-700 dark:text-gray-200">{item.message}</span>
              <span className="mt-1 block text-xs text-gray-600 dark:text-gray-300">{name} · <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}
              </time></span>
            </span>
          </button>
          {!compact && <div className="ml-auto flex flex-wrap items-center">
            <button className={control} disabled={update.isPending} onClick={()=>update.mutate({id:item._id,action:item.read?"unread":"read"})}>
              {item.read ? <FaRegEnvelope aria-hidden/> : <FaCheck aria-hidden/>}{toggle}
            </button>
            <button className={control} aria-label={"Dismiss "+item.title} title="Dismiss" disabled={update.isPending}
              onClick={()=>update.mutate({id:item._id,action:"dismiss"})}><FaTimes aria-hidden/></button>
          </div>}
        </li>;
      })}
    </ul>
  </>;
}

function ReadAll({ inbox }) {
  return <button className={control+" text-orange-800 dark:text-orange-300"}
    disabled={!inbox.data?.unread || inbox.update.isPending}
    onClick={()=>inbox.update.mutate({id:"read-all"})}>Mark all as read</button>;
}

export function NotificationBell() {
  const inbox = useInbox("all",1,true);
  const dialog = useRef(null);
  const unread = inbox.data?.unread || 0;
  const close = ()=>dialog.current?.close();
  if (!inbox.role) return null;
  return <>
    <button type="button" aria-haspopup="dialog" aria-label={"Notifications, "+unread+" unread"}
      className="relative grid size-11 shrink-0 place-items-center rounded-full text-lg text-gray-700 hover:bg-orange-100 hover:text-orange-800 dark:text-gray-100 dark:hover:bg-gray-700"
      onClick={()=>{dialog.current.showModal();inbox.refetch();}}>
      <FaBell aria-hidden/>
      {!!unread && <span className="absolute right-0 top-0 min-w-5 rounded-full bg-orange-700 px-1 text-center text-xs font-bold leading-5 text-white">{unread>99?"99+":unread}</span>}
    </button>
    {createPortal(<dialog ref={dialog} aria-label="Recent notifications"
      className="fixed inset-auto right-0 top-0 m-0 max-h-dvh w-full max-w-none bg-transparent text-gray-950 backdrop:bg-black/35 sm:right-5 sm:top-20 sm:w-[26rem] dark:text-gray-100"
      onClick={e=>{if(e.target===e.currentTarget)close();}}>
      <div className="flex h-dvh flex-col overflow-hidden bg-white sm:h-auto sm:max-h-[calc(100dvh-6rem)] sm:rounded-2xl dark:bg-gray-800">
        <header className="flex items-center justify-between px-4 pt-3"><h2 className="text-xl font-bold">Notifications</h2>
          <button className={control} onClick={close} aria-label="Close notifications"><FaTimes/></button>
        </header>
        <div className="flex flex-wrap items-center justify-between border-b border-gray-200 px-4 dark:border-gray-700">
          <span className="text-sm">{unread} unread</span><ReadAll inbox={inbox}/>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain sm:flex-auto"><Messages inbox={inbox} close={close} compact/></div>
        <Link className={control+" m-3 shrink-0 bg-orange-700 text-white hover:bg-orange-800 dark:hover:bg-orange-800"} onClick={close} to={center}>View all notifications</Link>
      </div>
    </dialog>,document.body)}
  </>;
}

export default function Notifications() {
  useTitle("Notifications");
  const [params,setParams] = useSearchParams();
  const [page,setPage] = useState(1);
  const filter = params.get("filter") || "all";
  const inbox = useInbox(filter,page);
  const { data, update } = inbox;
  const chef = inbox.role==="chef";
  const filters = { all:"All", unread:"Unread", ...Object.fromEntries(
    Object.entries(categories).filter(([key])=>chef || key!=="stock").map(([key,[name]])=>[key,name])) };
  return <section className="mx-auto max-w-4xl space-y-5 py-3">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Notifications</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300" role="status">
          {data ? data.unread+" unread" : "Inbox"} · Automatic updates
        </p>
      </div>
      <ReadAll inbox={inbox}/>
    </header>
    <PushSettings />
    <details className="rounded-2xl border border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-800">
      <summary className="cursor-pointer py-4 font-semibold">Notification preferences</summary>
      <p className="text-sm text-gray-600 dark:text-gray-300">Order, payment and account alerts stay on. Changes apply to future alerts.</p>
      <div className="flex flex-wrap gap-x-6 py-3">
        {(chef?["reviews","stock"]:["reviews"]).map(category=>
          <label key={category} className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="size-5 accent-orange-700" checked={!!data?.preferences[category]}
              disabled={!data || update.isPending}
              onChange={e=>update.mutate({id:"preferences",category,enabled:e.target.checked})}/>
            {category==="stock"?"Low stock and sold out":"Reviews and chef replies"}
          </label>)}
      </div>
    </details>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter notifications">
      {Object.entries(filters).map(([key,label])=><button key={key} aria-pressed={filter===key}
        className={control+" border border-gray-300 aria-pressed:border-orange-700 aria-pressed:bg-orange-700 aria-pressed:text-white dark:border-gray-600"}
        onClick={()=>{setPage(1);setParams(key==="all"?{}:{filter:key});}}>{label}</button>)}
    </div>
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <Messages inbox={inbox}/>
    </div>
    {(page>1 || data?.more) && <nav aria-label="Notification pages" className="flex flex-wrap items-center justify-center gap-3">
      <button className={control} disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
      <span>Page {page}</span>
      <button className={control} disabled={!data?.more} onClick={()=>setPage(page+1)}>Next</button>
    </nav>}
  </section>;
}
