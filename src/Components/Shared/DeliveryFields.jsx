import { DeliverySlots } from "./Availability";
import { useState } from "react";
import { Link } from "react-router";
import useAddressBook from "../../Hooks/useAddressBook";
import { localInput, readAddress, sharedZones } from "./delivery";

const input = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 py-3 text-base font-normal text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white";
const link = "inline-flex min-h-11 items-center font-semibold text-orange-800 underline dark:text-orange-300";

export function AddressFields({ entry = {}, zones, label = false }) {
  const match = zones?.find(zone=>zone.toLowerCase()===entry.zone?.toLowerCase());
  return <div className="grid min-w-0 gap-4 text-sm font-semibold">
    {label && <label>Address label<input className={input} name="label" maxLength={40} required placeholder="Home or work" defaultValue={entry.label}/></label>}
    <label>Delivery address
      <textarea required name="address" autoComplete="street-address" maxLength={480} rows={3}
        className={input} placeholder="Street, building, apartment and city" defaultValue={entry.address}/>
    </label>
    {zones ? <div>
      <label>Delivery area
        <select required className={input} name="zone" defaultValue={match || ""}>
          <option value="">Choose your area</option>
          {zones.map(zone=><option key={zone}>{zone}</option>)}
        </select>
      </label>
      {entry.zone && !match && <p role="alert" className="mt-2 text-amber-800 dark:text-amber-300">
        {entry.zone} is outside the delivery area. Choose an address in a listed area.
      </p>}
    </div> : <label>Area or neighborhood (optional)
      <input className={input} name="zone" maxLength={80} defaultValue={entry.zone} placeholder="Your local area"/>
    </label>}
    <label>Contact phone
      <input type="tel" name="phone" autoComplete="tel" maxLength={32} required className={input}
        defaultValue={entry.phone} placeholder="Include your area or country code"/>
    </label>
    <label>Delivery instructions (optional)
      <textarea name="instructions" rows={2} maxLength={400} defaultValue={entry.instructions} className={input}
        placeholder="Gate code, landmark or drop-off notes"/>
    </label>
  </div>;
}

function Schedule() {
  const [later,setLater] = useState(false);
  const now = Date.now();
  return <fieldset className="min-w-0 space-y-3">
    <legend className="text-sm font-semibold">Delivery time</legend>
    <div className="grid grid-cols-2 gap-2">
      {["As soon as possible","Schedule"].map((text,index)=>
        <button type="button" key={text} aria-pressed={later===!!index} onClick={()=>setLater(!!index)}
          className="min-h-11 rounded-xl border border-gray-300 px-2 py-2 text-sm font-semibold aria-pressed:border-orange-700 aria-pressed:bg-orange-700 aria-pressed:text-white dark:border-gray-600">{text}</button>)}
    </div>
    {later && <label className="block min-w-0 text-sm font-semibold">Requested arrival
      <input className={input+" appearance-none"} type="datetime-local" name="scheduledFor" required
        min={localInput(new Date(now+31*60000))} max={localInput(new Date(now+7*86400000))}/>
      <span className="mt-2 block text-sm font-normal">Choose 30 minutes to 7 days ahead in {Intl.DateTimeFormat().resolvedOptions().timeZone}. The requested time is not guaranteed.</span>
    </label>}
  </fieldset>;
}

export default function DeliveryFields({ meals }) {
  const book = useAddressBook();
  const [selected,setSelected] = useState(null);
  const [saving,setSaving] = useState(false);
  const [notice,setNotice] = useState("");
  const zones = sharedZones(meals);
  const id = selected ?? book.entries[0]?.id ?? (book.profile ? "profile" : "new");
  const entry = book.entries.find(row=>row.id===id) || (id==="profile" ? {address:book.profile} : {});
  async function save(event) {
    const form = new FormData(event.currentTarget.form);
    const address = readAddress(form);
    const label = form.get("saveLabel").trim();
    setNotice("");
    try {
      const result = await book.update.mutateAsync({ action:"add", entry:{...address,label} });
      setSelected(result.entries.at(-1).id);
      setSaving(false);
      setNotice("Address saved.");
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not save this address.");
    }
  }
  if (book.isPending) return <p role="status">Loading addresses...</p>;
  if (zones && !zones.length) return <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-950">
    These meals have no delivery area in common. Remove a dish or place separate orders.
  </p>;
  return <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
    {book.isError && <p role="alert">Saved addresses unavailable. You can enter a new address below.</p>}
    <div>
      <label className="block text-sm font-semibold">Deliver to
        <select className={input} value={id} disabled={book.update.isPending} onChange={e=>{
          setSelected(e.target.value);setNotice("");setSaving(false);
        }}>
          {book.entries.map((row,i)=><option key={row.id} value={row.id}>{row.label}{i===0?" (default)":""} · {row.address}</option>)}
          {book.profile && <option value="profile">Profile address</option>}
          <option value="new">New address</option>
        </select>
      </label>
      <Link to="/dashboard/addresses" className={link+" text-sm"}>Manage addresses</Link>
    </div>
    <AddressFields key={id+JSON.stringify(zones)} entry={entry} zones={zones}/>
    {entry.id && <p className="text-sm">Changes here apply only to this order.</p>}
    <div className="text-sm">
      {book.data && book.entries.length<10 && !entry.id && <>
        <button type="button" className={link} aria-expanded={saving} disabled={book.update.isPending}
          onClick={()=>setSaving(!saving)}>{saving?"Cancel saving":"Save to address book"}</button>
        {saving && <div className="space-y-2 rounded-xl bg-gray-100 p-3 dark:bg-gray-800">
          <label>Address label<input className={input} maxLength={40} name="saveLabel" placeholder="Home or work"/></label>
          <button type="button" disabled={book.update.isPending} className={link} onClick={save}>Save address</button>
        </div>}
      </>}
      {notice && <p role="status">{notice}</p>}
      {book.update.error?.response?.status===409 && <button className={link} type="button" onClick={()=>{book.refetch();book.update.reset();setNotice("");}}>Refresh addresses</button>}
    </div>
    <DeliverySlots meals={meals}><Schedule/></DeliverySlots>
  </div>;
}
