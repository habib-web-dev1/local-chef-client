import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import axios from "axios";
import { FaHistory, FaFire, FaStar } from "react-icons/fa";
import useAuth from "../../Hooks/useAuth";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { historyKey, readRecent } from "../../Hooks/recent";
import MealCard from "./MealCard";
import { MealPhoto } from "./MealParts";

export function PersonalMenu() {
  const { user, loading } = useAuth();
  return loading ? null : <History key={user?.uid || "guest"} uid={user?.uid} />;
}

function History({ uid }) {
  const [views, setViews] = useState(() => readRecent(uid));
  const [expanded, setExpanded] = useState(false);
  const api = useAxiosSecure();
  const { data, isError, refetch } = useQuery({
    queryKey: ["suggested", uid || "guest", views],
    enabled: !!uid || !!views.length, gcTime: 0, retry: 1,
    queryFn: async ({ signal }) => (uid
      ? await api.post("/meals/for-you", { views }, { signal })
      : await axios.post(import.meta.env.VITE_SERVER_URL + "/meals/suggested", { views }, { signal })).data,
  });
  function clear() {
    try { localStorage.removeItem(historyKey(uid)); } catch { /* Storage may be unavailable. */ }
    setViews([]);
  }
  if (isError) return <button className="min-h-11 underline" onClick={() => refetch()}>Reload personal picks</button>;
  if (!data) return null;
  const { recent, picks } = data;
  return <>
    {recent.length > 0 && <section aria-label="Recently viewed" className="rounded-3xl bg-orange-50 p-4 sm:p-6 dark:bg-gray-800">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="flex items-center gap-2 text-xl sm:text-2xl"><FaHistory className="text-orange-600" aria-hidden />Recently viewed</h2>
        <div className="flex flex-wrap gap-x-5 text-sm font-semibold underline">
          {recent.length > 4 && <button className="min-h-11" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Show all (" + recent.length + ")"}</button>}
          <button className="min-h-11" onClick={clear}>Clear history</button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {recent.slice(0, expanded ? 12 : 4).map(meal => <Link key={meal._id} to={"/meal/" + meal._id}
          className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-2 shadow-sm hover:ring-2 hover:ring-orange-500 dark:bg-gray-900">
          <div className="size-16 shrink-0 overflow-hidden rounded-xl"><MealPhoto meal={meal} /></div>
          <div className="min-w-0"><strong className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{meal.foodName}</strong>
            <span className="text-sm text-orange-800 dark:text-orange-300">{meal.stock === 0 ? "Sold out" : "$" + Number(meal.price).toFixed(2)}</span></div>
        </Link>)}
      </div>
    </section>}
    {picks.length > 0 && <section aria-label="Recommended for you">
      <h2 className="text-2xl tracking-tight sm:text-3xl">Recommended for you</h2>
      <p className="mb-5 mt-1 text-gray-600 dark:text-gray-300">{uid ? "Inspired by your recent views, favorites and confirmed orders." : "More dishes like the ones you viewed on this device."}</p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{picks.map(meal => <MealCard meal={meal} key={meal._id} />)}</div>
    </section>}
  </>;
}

export function Trends({ meals }) {
  const active = meals.length > 0;
  const top = useQuery({
    queryKey: ["top-rated-menu"], enabled: !active, staleTime: 60000,
    queryFn: async ({ signal }) => (await axios.get(import.meta.env.VITE_SERVER_URL + "/meals", {
      params: { available: 1, minRating: 4, sort: "rating", limit: 4 }, signal,
    })).data.meals,
  });
  const dishes = active ? meals : top.data;
  if (!dishes?.length) return null;
  const Icon = active ? FaFire : FaStar;
  return <section aria-label="Trending dishes">
    <h2 className="flex items-center gap-2 text-2xl tracking-tight sm:text-3xl"><Icon aria-hidden className="text-orange-600" />{active ? "Trending dishes" : "Top-rated dishes"}</h2>
    <p className="mb-5 mt-1 text-gray-600 dark:text-gray-300">{active ? "Ranked by confirmed orders, favorites and positive reviews in the last 30 days." : "Rated four stars or higher. Trending dishes will appear here as new activity comes in."}</p>
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{dishes.map(meal => <MealCard key={meal._id} meal={meal} />)}</div>
  </section>;
}
