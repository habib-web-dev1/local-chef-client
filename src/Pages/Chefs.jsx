import ChefBadge from "../Components/Shared/ChefBadge";
import useKitchen from "../Components/Shared/useKitchen";
import { currentCredential, liveCredential } from "../Components/Shared/credential";
import ReviewList from "../Components/Shared/ReviewList";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { FaArrowLeft, FaArrowRight, FaSearch, FaStar, FaUtensils } from "react-icons/fa";
import useTitle from "../Hooks/useTitle";
import { Availability } from "../Components/Shared/Availability";
import MealCard from "../Components/Shared/MealCard";

const shell = "mx-auto w-full max-w-7xl px-4 py-8 text-gray-950 dark:text-white sm:px-8 lg:px-12 [overflow-wrap:anywhere]";
const panel = "overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900";
const accent = "font-semibold text-orange-800 dark:text-orange-300";
const grid = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
const pill = "min-h-11 rounded-full border border-gray-300 px-4 text-sm font-semibold capitalize aria-pressed:border-orange-700 aria-pressed:bg-orange-700 aria-pressed:text-white dark:border-gray-600";
const plural = (n, label) => n + " " + label + (n === 1 ? "" : "s");

function Portrait({ chef }) {
  const [failed, setFailed] = useState(false);
  return <div className="relative -mt-12 grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white bg-orange-100 text-3xl font-black text-orange-900 dark:border-gray-900">
    {chef.photoURL && !failed ? <img alt="" className="size-full object-cover" src={chef.photoURL} onError={() => setFailed(true)} />
      : chef.displayName.replace(/^Chef /i, "").slice(0, 1)}
  </div>;
}

function Cover({ chef, large }) {
  const [failed, setFailed] = useState(false);
  return <div className={"relative grid place-items-center overflow-hidden bg-gradient-to-br from-orange-100 to-amber-200 " + (large ? "h-44 sm:h-60" : "h-44")}>
    {chef.cover && !failed ? <img src={chef.cover} onError={() => setFailed(true)} alt=""
      className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />
      : <FaUtensils className="text-4xl text-orange-800" />}
    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
  </div>;
}

function Rating({ chef }) {
  return <span className="inline-flex flex-wrap items-center gap-1.5 text-sm">
    {chef.reviewsCount ? <><FaStar aria-hidden className="text-amber-500" />
      <strong>{chef.rating.toFixed(1)} / 5</strong> ({plural(chef.reviewsCount, "review")})</> : "Not yet rated"}
  </span>;
}

function Directory({ chefs }) {
  const [term, setTerm] = useState("");
  const [order, setOrder] = useState("rating");
  const [verified,setVerified]=useState(false);
  const availability=useKitchen("availability");
  const visible = chefs.filter(c=>!verified || currentCredential(liveCredential(availability,c._id,c.verifiedUntil))).filter(c => [c.displayName, c.specialty, ...c.tags].join(" ").toLowerCase().includes(term.trim().toLowerCase()));
  if (order === "meals") visible.sort((a, b) => b.totalMeals - a.totalMeals);
  if (order === "name") visible.sort((a, b) => a.displayName.localeCompare(b.displayName));
  return <main className={shell}>
    <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Meet the chefs</h1>
    <p className="mt-3 text-gray-600 dark:text-gray-300">Explore local kitchens, read customer reviews and choose a meal.</p>
    <div className="my-7 flex flex-col gap-3 sm:flex-row">
      <label className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-gray-300 px-4 focus-within:ring-2 focus-within:ring-orange-600 dark:border-gray-600">
        <FaSearch aria-hidden className="shrink-0 text-orange-600" />
        <input type="search" aria-label="Search chefs" placeholder="Chef, specialty or category" value={term}
          onChange={e => setTerm(e.target.value)} className="min-w-0 flex-1 bg-transparent py-3 outline-none" />
      </label>
      <select aria-label="Sort chefs" value={order} onChange={e => setOrder(e.target.value)}
        className="rounded-2xl border border-gray-300 bg-white px-4 py-3 dark:border-gray-600 dark:bg-gray-900">
        <option value="rating">Highest rated</option><option value="meals">Most meals</option><option value="name">Name A to Z</option>
      </select>
    </div>
    <div className="mb-5 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-950">
      <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5 accent-emerald-700" checked={verified} onChange={e=>setVerified(e.target.checked)}/>Verified chefs only</label>
      <p className="text-sm">A badge means LocalChef reviewed a food safety certificate or kitchen permit. It does not guarantee food quality or allergen safety. Ask the chef about your needs before ordering.</p>
    </div>
    {!visible.length && verified && <button className={accent+" min-h-11"} onClick={()=>setVerified(false)}>Show all chefs</button>}
    <p className="mb-4 font-semibold" role="status">{plural(visible.length, "chef")}</p>
    {!visible.length && term && <button className={accent} onClick={() => setTerm("")}>Clear search</button>}
    <div className={grid}>{visible.map(chef => <Link key={chef._id} to={"/chefs/" + chef._id}
      className={panel + " group flex min-w-0 flex-col hover:border-orange-500 hover:shadow-lg"}>
      <Cover chef={chef} />
      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <Portrait chef={chef} />
        <h2 className="text-2xl font-bold tracking-tight">{chef.displayName}</h2><ChefBadge id={chef._id} until={chef.verifiedUntil}/><Availability id={chef._id}/>
        <Rating chef={chef} />
        <p className="mb-2 capitalize">{chef.specialty || chef.tags.join(" / ")}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4 dark:border-gray-700">
          <span>{plural(chef.totalMeals, "meal")}</span><span className={accent + " inline-flex items-center gap-2"}>Visit kitchen <FaArrowRight aria-hidden /></span>
        </div>
      </div>
    </Link>)}</div>
  </main>;
}

function Feedback({ chef }) {
  if (!chef.reviewsCount) return <p>No reviews yet.</p>;
  return <section aria-label="Customer reviews" className="grid items-start gap-5 md:grid-cols-[15rem_minmax(0,1fr)]">
    <div className={panel + " space-y-3 p-5"}>
      <Rating chef={chef} />
      {[5,4,3,2,1].map(value => {
        const count = chef.reviews.filter(r => Math.round(r.rating) === value).length;
        return <div key={value} className="flex items-center gap-3 text-sm">
          <span>{value} star</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div className="h-full bg-amber-500" style={{ width: count / chef.reviewsCount * 100 + "%" }} />
          </div>
          {count}
        </div>;
      })}
    </div>
    <ReviewList rows={chef.reviews}/>
  </section>;
}

function Kitchen({ chef }) {
  const [reviews, setReviews] = useState(false);
  const [category, setCategory] = useState("");
  const categories = [...new Set(chef.menu.map(m => m.category).filter(Boolean))];
  const dishes = chef.menu.filter(m => !category || m.category === category);
  return <main className={shell + " space-y-6"}>
    <Link className={accent + " inline-flex items-center gap-2 py-2"} to="/chefs"><FaArrowLeft aria-hidden /> All chefs</Link>
    <header className={panel}>
      <Cover chef={chef} large />
      <div className="space-y-3 px-5 pb-6 sm:px-8">
        <Portrait chef={chef} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{chef.displayName}</h1><Availability id={chef._id}/>
            <Link to={"/dashboard/messages?store=" + chef._id} className="inline-flex min-h-11 items-center rounded-xl bg-orange-700 px-4 font-semibold text-white">Message chef</Link>
          <Rating chef={chef} />
        </div>
        <ChefBadge id={chef._id} until={chef.verifiedUntil} detail/>
        {chef.specialty && <p className={accent}>{chef.specialty}</p>}
        {chef.bio && <p className="max-w-3xl whitespace-pre-wrap leading-relaxed">{chef.bio}</p>}
        <div className="flex flex-wrap gap-2">{chef.tags.map(tag => <span key={tag} className="rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold capitalize text-orange-900">{tag}</span>)}</div>
      </div>
    </header>
    <div className="flex flex-wrap gap-2">
      <button className={pill} aria-pressed={!reviews} onClick={() => setReviews(false)}>Menu ({chef.totalMeals})</button>
      <button className={pill} aria-pressed={reviews} onClick={() => setReviews(true)}>Reviews ({chef.reviewsCount})</button>
    </div>
    {reviews ? <Feedback chef={chef} /> : <>
      {categories.length > 1 && <div className="flex flex-wrap gap-2">
        {["", ...categories].map(c => <button key={c} aria-pressed={category === c} className={pill} onClick={() => setCategory(c)}>{c || "All meals"}</button>)}
      </div>}
      {dishes.length ? <div className={grid}>{dishes.map(meal => <MealCard key={meal._id} meal={{...meal,storeId:chef._id,verifiedUntil:chef.verifiedUntil}} />)}</div>
        : <p>No meals available right now. <Link to="/chefs" className={accent}>Explore other kitchens</Link></p>}
    </>}
  </main>;
}

export default function Chefs() {
  const { id } = useParams();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["storefronts", id || "directory"],
    queryFn: async ({ signal }) => (await axios.get(import.meta.env.VITE_SERVER_URL + "/users/chefs" + (id ? "/" + encodeURIComponent(id) : ""), { signal })).data,
    retry: (count, err) => err.response?.status !== 404 && count < 1,
    refetchInterval: 60000,
  });
  useTitle(data?.displayName || "Local chefs");
  if (isPending) return <main className={shell} role="status">Loading kitchens...</main>;
  if (isError) return <main className={shell}>
    {error.response?.status === 404 ? <h1>Kitchen unavailable</h1> : <button onClick={() => refetch()} className={pill}>Retry loading chefs</button>}
    <Link to="/chefs" className={accent + " ml-3"}>All chefs</Link>
  </main>;
  return id ? <Kitchen key={id} chef={data} /> : <Directory chefs={data} />;
}
