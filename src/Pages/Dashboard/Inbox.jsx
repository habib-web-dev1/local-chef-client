import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { FaArrowLeft, FaPaperPlane, FaRegComments } from "react-icons/fa";
import { api } from "../../Hooks/useAxiosSecure";
import useAuth from "../../Hooks/useAuth";
import useTitle from "../../Hooks/useTitle";

const labels = { chats: "Messages", tickets: "My support tickets", desk: "Support desk" };
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-2 font-semibold text-white hover:bg-orange-800 disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 px-3 py-2 font-semibold dark:border-gray-600";
const field = "block w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 py-3 text-base text-gray-950 dark:border-gray-600 dark:bg-gray-900 dark:text-white";
const date = at => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const panel = "min-w-0 rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800";

function Thread({ box, id: selected, orderId, storeId, base, reset, open, scope }) {
  const cache = useQueryClient();
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [older, setOlder] = useState([]);
  const [more, setMore] = useState(true);
  const history = useRef(null);
  const ticket = box !== "chats";
  const context = useQuery({
    queryKey: [...scope, "context", orderId, storeId], enabled: !selected && !ticket, gcTime: 0, retry: false,
    queryFn: async ({signal}) => (await api.get("/inbox/chats/context", { signal, params: { order: orderId, store: storeId } })).data,
  });
  const id = selected || context.data?.id;
  const { data, isError, refetch } = useQuery({
    queryKey: [...scope, id], enabled: !!id, gcTime: 0, retry: 1, refetchInterval: 12000,
    queryFn: async ({ signal }) => (await api.get(base + "/" + id, { signal })).data,
  });
  const count = data?.count;
  useEffect(() => {
    if (!data?.unread || document.hidden) return;
    api.patch(base + "/" + id + "/seen", { count }).then(() =>
      cache.invalidateQueries({ queryKey: scope })).catch(() => {});
  }, [data?.unread, count, base, id, cache, scope]);
  useEffect(() => {
    const el = history.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  const messages = [...older, ...(data?.messages || [])];
  async function previous() {
    setBusy(true);
    setError("");
    try {
      const { data: page } = await api.get(base + "/" + id, { params: { before: messages[0].seq } });
      setOlder([...page.messages, ...older]);
      setMore(page.more);
    } catch { setError("Unable to load earlier messages."); }
    finally { setBusy(false); }
  }
  async function send(status) {
    if (busy || (!status && !body.trim())) return;
    setBusy(true);
    setError("");
    try {
      const path = id ? base + "/" + id : base;
      const result = status ? await api.patch(path, { status }) :
        await api.post(path, { text: body.trim(), subject: subject.trim(), orderId, storeId });
      setBody("");
      cache.invalidateQueries({ queryKey: scope });
      if (!id) open(result.data.id);
    } catch (e) {
      setError(e.response?.data?.message || "Check the conversation and try again.");
      if (id) refetch();
    } finally { setBusy(false); }
  }
  const closed = data?.status === "resolved";
  return <section className={panel + " space-y-4 p-4 sm:p-6"}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <button className={secondary} onClick={reset}><FaArrowLeft /> Inbox</button>
      {ticket && data && <button disabled={busy} className={secondary} onClick={() => send(closed ? "open" : "resolved")}>
        {closed ? "Reopen ticket" : "Resolve ticket"}</button>}
    </header>
    {!ticket && !selected && context.isError ? <p role="alert">This kitchen is unavailable. Choose another chef or check your order.</p> :
      !ticket && !selected && context.isPending ? <p>Finding conversation…</p> :
      id && !data ? isError ? <button className={secondary} onClick={() => refetch()}>Retry opening conversation</button> :
      <p role="status">Opening conversation…</p> : <>
      <div>
        <h2 className="text-xl font-bold">{data?.subject || (ticket ? "New ticket" : "Message " + context.data?.name)}</h2>
        {data && <p className="text-sm">{data.name} {ticket && " · #" + id.slice(-8) + " · " + data.status}</p>}
        {(!data && orderId || (ticket && data?.orderId)) && <p className="text-sm">Order #{orderId || data.orderId}</p>}
      </div>
      {data && <div ref={history} role="log" aria-label="Message history" className="max-h-[48dvh] space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-gray-50 p-3 dark:bg-gray-900">
        {data.more && more && <button className={secondary} disabled={busy} onClick={previous}>Earlier messages</button>}
        {messages.map(m => <div key={m._id} className={"w-fit max-w-[90%] rounded-2xl px-4 py-3 " +
          (m.mine ? "ml-auto rounded-br-sm bg-emerald-900 text-white" : "rounded-bl-sm bg-white shadow-sm dark:bg-gray-700")}>
          <p className="whitespace-pre-wrap">{m.text}</p>
          <p className="mt-1 text-xs opacity-80">{m.mine ? box === "desk" ? "Support" : "You" : data.name} · {date(m.at)}</p>
        </div>)}
      </div>}
      {closed ? <p>This ticket is resolved. Reopen it to continue.</p> :
        <form className="space-y-3" onSubmit={event => { event.preventDefault(); send(); }}>
          {!id && ticket && <label className="block font-semibold">Subject<input className={field} required maxLength={120}
            value={subject} onChange={e => setSubject(e.target.value)} /></label>}
          <textarea className={field} aria-label="Message" placeholder={ticket ? "Describe the issue or write a reply…" : "Write a message…"}
            rows={3} required maxLength={2000} value={body} onChange={e => setBody(e.target.value)} disabled={busy}/>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 basis-44 text-xs">Keep passwords and payment details private. {body.length}/2000</p>
            <button disabled={busy || !body.trim() || (!id && ticket && !subject.trim())} className={button}>
              <FaPaperPlane />{busy ? "Sending…" : !id && ticket ? "Create ticket" : "Send"}</button>
          </div>
        </form>}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export default function Inbox({ box }) {
  useTitle(labels[box]);
  const { user, dbUser } = useAuth();
  const [params, set] = useSearchParams();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const id = params.get("id"), orderId = params.get("order"), storeId = params.get("store");
  const active = !!id || (box === "tickets" && (params.has("new") || !!orderId)) || (box === "chats" && (!!storeId || !!orderId));
  const base = "/inbox/" + box;
  const scope = useMemo(() => ["threads", user.uid, dbUser?.role, box], [user.uid, dbUser?.role, box]);
  const { data, isError, refetch } = useQuery({
    queryKey: [...scope, "list", page, status], gcTime: 0, refetchInterval: 15000, retry: 1,
    queryFn: async ({ signal }) => (await api.get(base, { params: { page, status }, signal })).data,
  });
  const open = id => set({ id });
  return <section className="mx-auto max-w-6xl space-y-5 text-gray-950 [overflow-wrap:anywhere] dark:text-gray-100">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black sm:text-3xl">{labels[box]}</h1>
      {box === "tickets" && <button className={button} onClick={() => set({ new: "1" })}>New ticket</button>}
      {box === "chats" && <Link className={secondary} to="/chefs">Find a chef</Link>}
    </header>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,2fr)_minmax(0,3fr)]">
      <section className={panel + " overflow-hidden " + (active ? "hidden lg:block" : "")}>
        <div className="flex flex-wrap items-center justify-between gap-2 p-3">
          {box !== "chats" && <select className={secondary + " bg-white dark:bg-gray-800"} aria-label="Ticket status" value={status}
            onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All tickets</option><option value="open">Open</option><option value="resolved">Resolved</option>
          </select>}
          <button className="min-h-11 px-2 font-semibold underline" onClick={() => refetch()}>Refresh</button>
        </div>
        {isError ? <p role="alert" className="p-4">Unable to load conversations. Try Refresh.</p> :
          !data ? <p className="p-4">Loading…</p> : !data.items.length && <p className="p-5">{box === "chats" ?
            "No messages yet. Start a conversation from a chef’s store or your orders." : "No tickets in this view."}</p>}
        <div className="max-h-[65dvh] overflow-y-auto">
          {data?.items.map(row => <button key={row._id} onClick={() => open(row._id)} aria-current={id === row._id}
            className={"block w-full border-t border-gray-200 p-4 text-left hover:bg-orange-50 dark:border-gray-700 dark:hover:bg-gray-700 " +
              (id === row._id ? "bg-orange-50 dark:bg-gray-700" : "")}>
            <span className="block truncate font-bold">{row.unread && <span className="mr-2 text-orange-700 dark:text-orange-300">New</span>}{row.name}</span>
            <span className="block truncate text-sm font-semibold">{row.subject}</span>
            <span className="block truncate text-sm">{row.preview}</span>
            <span className="mt-1 block text-xs opacity-75">{box !== "chats" && row.status + " · "}{date(row.updatedAt)}</span>
          </button>)}
        </div>
        {(page > 1 || data?.more) && <div className="flex justify-between p-3">
          <button className={secondary} disabled={page === 1} onClick={() => setPage(page-1)}>Previous</button>
          <button className={secondary} disabled={!data?.more} onClick={() => setPage(page+1)}>Next</button>
        </div>}
      </section>
      {active ? <Thread key={box + params.toString()} {...{ box, id, base, orderId, storeId, scope, open }} reset={() => set({})}/> :
        <div className={panel + " hidden space-y-3 p-12 text-center lg:block"}><FaRegComments className="mx-auto text-4xl text-orange-600" />
          <p>Select a {box === "chats" ? "conversation" : "ticket"} to read and reply.</p></div>}
    </div>
  </section>;
}
