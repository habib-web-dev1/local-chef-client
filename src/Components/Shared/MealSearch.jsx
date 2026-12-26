import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { FaSearch } from "react-icons/fa";
import axios from "axios";

export default function MealSearch({ params, onSearch }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState(params?.get("search") || "");
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setPhrase(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);
  const tooLong = term.trim().split(/\s+/).length > 12;
  const ready = !tooLong && open && phrase.length >= 2 && phrase === term.trim();
  const { data } = useQuery({
    queryKey: ["quick-search", phrase, params?.toString()], enabled: ready, staleTime: 30000, retry: false,
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams(params);
      query.delete("page");
      query.set("search", phrase);
      query.set("limit", "4");
      return (await axios.get(import.meta.env.VITE_SERVER_URL + "/meals", { signal, params: query })).data;
    },
  });
  return <form role="search" className={onSearch ? "w-full min-w-0 max-w-lg md:flex-1" : "mt-6"}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
    onSubmit={event => {
      event.preventDefault();
      setOpen(false);
      if (tooLong) return;
      if (onSearch) onSearch(term.trim());
      else navigate("/meals?" + new URLSearchParams({ search: term.trim() }));
    }}>
    <div className="flex items-center gap-2 rounded-full border border-gray-300 bg-white p-1.5 pl-4 text-gray-950 focus-within:ring-2 focus-within:ring-orange-600">
      <input type="search" name="search" maxLength={120} placeholder="Dish, ingredient or chef" aria-label="Search meals"
        value={term} onChange={event => { setTerm(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        className="min-w-0 flex-1 [color-scheme:light]" />
      <button aria-label="Search" className="grid size-11 shrink-0 place-items-center rounded-full bg-orange-700 text-white hover:bg-orange-800"><FaSearch /></button>
    </div>
    {tooLong && <p role="alert" className="mt-2 text-sm">Use up to 12 search terms.</p>}
    {ready && data && <div className="mt-2 divide-y divide-gray-200 rounded-2xl bg-white px-4 text-sm text-gray-950 shadow-sm">
      <p className="py-2 text-xs font-semibold" role="status">{data.totalItems ? "Matching meals · " + data.totalItems : "No matches. Try another dish or ingredient."}</p>
      {data.meals.map(meal => <Link key={meal._id} to={"/meal/" + meal._id}
        className="flex min-h-11 items-center justify-between gap-3 py-2 hover:text-orange-800">
        <span className="min-w-0 truncate font-semibold">{meal.foodName}</span>
        <span className="shrink-0">{meal.stock === 0 || (meal.status && meal.status !== "available") ? "Unavailable" : "$" + Number(meal.price).toFixed(2)}</span>
      </Link>)}
    </div>}
  </form>;
}
