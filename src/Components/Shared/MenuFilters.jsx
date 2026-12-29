import { useEffect, useRef, useState } from "react";
import { FaSlidersH, FaTimes } from "react-icons/fa";

const field = "mt-2 block min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-950 dark:border-gray-600 dark:bg-gray-900 dark:text-white";
const keys = ["open", "exclude", "deals", "diet", "cuisine", "category", "chef", "minRating", "maxMinutes", "available", "minPrice", "maxPrice"];

function PriceRange({ params, bounds }) {
  const [min, setMin] = useState(params.get("minPrice") ?? "");
  const [max, setMax] = useState(params.get("maxPrice") ?? "");
  const floor = Math.floor(bounds?.min ?? 0);
  const ceiling = Math.ceil(bounds?.max ?? 0);
  const clamp = n => Math.max(floor, Math.min(ceiling, n));
  const low = clamp(min === "" ? floor : Number(min));
  const high = clamp(max === "" ? ceiling : Number(max));
  const percent = n => (n - floor) / (ceiling - floor) * 100 + "%";
  const invalid = min !== "" && max !== "" && Number(min) > Number(max);

  return (
    <fieldset className="min-w-0">
      <legend>Price range</legend>
      {ceiling > floor && (
        <div className="relative mx-2 mt-1 h-11">
          <div className="absolute inset-x-0 top-5 h-1 rounded-full bg-gray-200 dark:bg-gray-600">
            <div className="absolute h-full bg-orange-600" style={{ left: percent(low), right: "calc(100% - " + percent(high) + ")" }} />
          </div>
          <input aria-label="Minimum price slider" type="range" min={floor} max={ceiling} step="0.01"
            className="menu-range" value={low} style={{ zIndex: low === ceiling ? 2 : 0 }}
            aria-valuetext={"$" + low} onChange={e => {
              const value = Math.min(high, Number(e.target.value));
              setMin(value === floor ? "" : String(value));
            }} />
          <input aria-label="Maximum price slider" type="range" min={floor} max={ceiling} step="0.01"
            className="menu-range" value={high} aria-valuetext={"$" + high}
            onChange={e => {
              const value = Math.max(low, Number(e.target.value));
              setMax(value === ceiling ? "" : String(value));
            }} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs font-medium">Min ($)
          <input type="number" name="minPrice" min="0" step="0.01" inputMode="decimal" placeholder={String(floor)}
            className={field} value={min} onChange={e => setMin(e.target.value)} />
        </label>
        <label className="text-xs font-medium">Max ($)
          <input type="number" name="maxPrice" min="0" step="0.01" inputMode="decimal" placeholder={bounds ? String(ceiling) : "Any"}
            className={field} value={max} onChange={e => setMax(e.target.value)} />
        </label>
      </div>
      {invalid && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">Minimum price must be at or below maximum price.</p>}
    </fieldset>
  );
}

function FilterForm({ params, data, apply, close }) {
  const selected = params.getAll("category");
  const choices = [...new Set([...(data?.categories ?? []), ...selected])];
  const chefs = [...new Set([...(data?.chefs ?? []), params.get("chef")].filter(Boolean))];

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("minPrice") && form.get("maxPrice") && Number(form.get("minPrice")) > Number(form.get("maxPrice"))) {
      event.currentTarget.elements.minPrice.focus();
      return;
    }
    const next = new URLSearchParams(params);
    keys.forEach(key => next.delete(key));
    for (const [key, value] of form) if (value) next.append(key, value);
    close?.();
    apply(next);
  }

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col text-sm font-semibold">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-3 dark:border-gray-700">
        <h2 className="flex items-center gap-2 text-xl"><FaSlidersH className="text-orange-600" />Filters</h2>
        {close && <button type="button" aria-label="Close filters" className="grid size-11 place-items-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700" onClick={close}><FaTimes /></button>}
      </div>
      <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-5 lg:order-last lg:overscroll-auto">
        <fieldset>
          <legend className="mb-1">Category</legend>
          {choices.map(name => (
            <label className="flex min-h-10 cursor-pointer items-center gap-3 font-normal capitalize [overflow-wrap:anywhere]" key={name}>
              <input type="checkbox" className="size-5 shrink-0 accent-orange-700" name="category" value={name} defaultChecked={selected.includes(name)} />{name}
            </label>
          ))}
        </fieldset>
        <label className="block">Exclude an ingredient
          <input type="text" name="exclude" maxLength={120} placeholder="e.g. onion" defaultValue={params.get("exclude") || ""} className={field} />
          <span className="mt-1 block text-xs font-normal">Checks listed ingredients only. Confirm allergies with the chef.</span>
        </label>
        {[["cuisine", "Cuisine", data?.cuisines], ["diet", "Dietary preference", data?.diets]].map(([key, label, values]) =>
          (values?.length || params.has(key)) ? <label className="block" key={key}>{label}
            <select name={key} className={field} defaultValue={params.get(key) || ""}>
              <option value="">Any</option>
              {[...new Set([...(values || []), params.get(key)].filter(Boolean))].map(value => <option key={value}>{value}</option>)}
            </select>
          </label> : null)}
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="open" value="1" defaultChecked={params.has("open")} className="size-5 accent-orange-700" />Accepting orders now</label>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="deals" value="1" defaultChecked={params.has("deals")} className="size-5 accent-orange-700" />Discounted only</label>
        <PriceRange params={params} bounds={data?.priceRange} />
        <label className="block">Chef
          <select className={field} name="chef" defaultValue={params.get("chef") || ""}>
            <option value="">All chefs</option>
            {chefs.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="block">Minimum rating
          <select className={field} name="minRating" defaultValue={params.get("minRating") || ""}>
            <option value="">Any rating</option>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n === 5 ? "5 stars" : n + "+ stars"}</option>)}
          </select>
        </label>
        <label className="block">Estimated delivery
          <select className={field} name="maxMinutes" defaultValue={params.get("maxMinutes") || ""}>
            <option value="">Any time</option>
            {[15, 20, 25, 30, 45, 60].map(n => <option key={n} value={n}>Within {n} minutes</option>)}
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input className="size-5 accent-orange-700" name="available" type="checkbox" value="1" defaultChecked={params.has("available")} />
          Available only
        </label>
      </div>
      <div className="flex shrink-0 items-center gap-4 border-t border-gray-200 p-4 lg:border-t-0 lg:border-b lg:py-3 dark:border-gray-700">
        <button type="button" className="min-h-11 px-1 underline" onClick={() => {
          const next = new URLSearchParams(params);
          keys.forEach(key => next.delete(key));
          close?.();
          apply(next);
        }}>Reset</button>
        <button className="min-h-11 grow rounded-xl bg-orange-700 px-3 py-3 text-white hover:bg-orange-800">Apply filters</button>
      </div>
    </form>
  );
}

export default function MenuFilters({ params, data, apply }) {
  const dialog = useRef(null);
  const [version, setVersion] = useState(0);
  const count = keys.reduce((sum, key) => sum + params.getAll(key).length, 0);
  const resetKey = JSON.stringify(keys.map(key => params.getAll(key))) + ":" + version;
  const commit = next => {
    setVersion(v => v + 1);
    apply(next);
  };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const handleChange = () => { if (desktop.matches) dialog.current?.close(); };
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);

  return (
    <>
      <aside className="sticky top-24 row-span-2 hidden max-h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white lg:flex dark:border-gray-700 dark:bg-gray-800">
        <FilterForm key={resetKey} params={params} data={data} apply={commit} />
      </aside>
      <button aria-haspopup="dialog" onClick={() => dialog.current.showModal()}
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-300 px-3 font-semibold lg:hidden dark:border-gray-600">
        <FaSlidersH /> Filters{count ? " (" + count + ")" : ""}
      </button>
      <dialog ref={dialog} aria-label="Meal filters" onClose={() => setVersion(v => v + 1)}
        className="meal-drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-sm bg-white text-gray-950 shadow-2xl backdrop:bg-gray-950/60 dark:bg-gray-800 dark:text-white">
        <FilterForm key={resetKey} params={params} data={data} apply={commit} close={() => dialog.current.close()} />
      </dialog>
    </>
  );
}
