import { useState } from "react";
import { FaMapMarkerAlt, FaPlus } from "react-icons/fa";
import { AddressFields } from "../../../Components/Shared/DeliveryFields";
import { readAddress } from "../../../Components/Shared/delivery";
import useAddressBook from "../../../Hooks/useAddressBook";
import useTitle from "../../../Hooks/useTitle";

const panel = "min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-700 dark:bg-gray-800";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold disabled:opacity-50";
const primary = button+" bg-orange-700 text-white hover:bg-orange-800";
const secondary = button+" border border-gray-300 hover:border-orange-600 dark:border-gray-600";

export default function Addresses() {
  useTitle("Saved addresses");
  const {entries,profile,isPending,isError,refetch,update} = useAddressBook();
  const [editing,setEditing] = useState(null);
  const [notice,setNotice] = useState("");
  function start(row) {
    setEditing(row);
    setNotice("");
    update.reset();
  }
  function change(payload) {
    setNotice("");
    update.mutate(payload, {onSuccess:()=>{
      setEditing(null);
      setNotice(payload.action==="delete" ? "Address removed." : payload.action==="default" ? "Default address updated." : "Address saved.");
    }});
  }
  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change({action:editing.id?"edit":"add", id:editing.id, entry:readAddress(form), makeDefault:form.has("default")});
  }
  if (isPending) return <p role="status">Loading addresses...</p>;
  if (isError) return <p role="alert">Could not load addresses. <button className={secondary} onClick={()=>refetch()}>Retry</button></p>;
  return <section className="mx-auto max-w-4xl space-y-5 py-3 [overflow-wrap:anywhere]">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Saved addresses</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Your default address fills in automatically at checkout.</p>
      </div>
      {!editing && entries.length<10 && <button disabled={update.isPending} className={primary} onClick={()=>start({})}>
        <FaPlus aria-hidden/> Add address
      </button>}
    </header>
    {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-950">{notice}</p>}
    {update.isError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-950">
      {update.error.response?.data?.message || "Could not update your addresses."}
      {update.error.response?.status===409 && <button className={button} onClick={()=>{start(null);refetch();}}>Refresh</button>}
    </p>}
    {editing ? <form className={panel+" mx-auto max-w-xl"} onSubmit={submit}>
      <h2 className="text-xl font-bold">{editing.id?"Edit address":"Add address"}</h2>
      <AddressFields label entry={editing}/>
      {!!entries.length && entries[0].id!==editing.id && <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="default" className="size-5 accent-orange-700"/> Make default
      </label>}
      <div className="flex flex-wrap gap-3">
        <button className={primary} disabled={update.isPending}>Save address</button>
        <button type="button" className={secondary} disabled={update.isPending} onClick={()=>start(null)}>Cancel</button>
      </div>
    </form> : <>
      {!entries.length && <div className={panel+" text-center"}>
        <FaMapMarkerAlt aria-hidden className="mx-auto text-3xl text-orange-600"/>
        <h2 className="text-xl font-bold">No saved addresses yet</h2>
        {profile ? <><p>{profile}</p><button className={secondary} onClick={()=>start({label:"Home",address:profile})}>Use profile address</button></>
          : <p>Add a home or work address to save time on your next order.</p>}
      </div>}
      <div className="grid gap-4 md:grid-cols-2">
        {entries.map((row,i)=><article key={row.id} className={panel+" flex flex-col"}>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">{row.label}</h2>
            {!i && <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-950">Default</span>}
          </header>
          <div className="flex-1 space-y-2">
            <p className="whitespace-pre-line">{row.address}</p>
            {row.zone && <p className="font-semibold">{row.zone}</p>}
            <p>{row.phone}</p>
            {row.instructions && <p className="whitespace-pre-line text-sm text-gray-600 dark:text-gray-300">{row.instructions}</p>}
          </div>
          <fieldset disabled={update.isPending} className="flex min-w-0 flex-wrap gap-2">
            <button className={secondary} onClick={()=>start(row)}>Edit</button>
            {!!i && <button className={secondary} onClick={()=>change({action:"default",id:row.id})}>Make default</button>}
            <button className={button+" text-red-700 dark:text-red-300"} onClick={()=>{
              if (window.confirm("Remove "+row.label+" from your address book?")) change({action:"delete",id:row.id});
            }}>Remove</button>
          </fieldset>
        </article>)}
      </div>
    </>}
  </section>;
}
