import MealSearch from "../Components/Shared/MealSearch";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { FaTimes } from "react-icons/fa";
import axios from "axios";
import useTitle from "../Hooks/useTitle";
import MealCard from "../Components/Shared/MealCard";
import MenuFilters from "../Components/Shared/MenuFilters";
import { MealCardSkeleton } from "../Components/UI/SkeletonLoader";

const sorts = {
  createdAt: ["Newest first", "createdAt", "desc"],
  rating: ["Highest rated", "rating", "desc"],
  cheapest: ["Price: low to high", "price", "asc"],
  price: ["Price: high to low", "price", "desc"],
  name: ["Name: A to Z", "foodName", "asc"],
};
const labels = {
  cuisine: value => value, diet: value => value, exclude: value => "Without " + value, deals: () => "Discounted",
  search: value => "Search: " + value,
  category: value => value.charAt(0).toUpperCase() + value.slice(1),
  chef: value => value,
  minPrice: value => "From $" + value,
  maxPrice: value => "Up to $" + value,
  minRating: value => value + "+ stars",
  maxMinutes: value => "Within " + value + " min",
  open: () => "Accepting orders now",
  available: () => "Available only",
};
const action = "rounded-xl bg-orange-700 px-4 py-3 font-semibold text-white hover:bg-orange-800";

export default function MealsPage() {
  useTitle("All Meals");
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") || 1);
  const sort = Object.hasOwn(sorts, params.get("sort")) ? params.get("sort") : "createdAt";
  const chips = [...params].filter(([key, value]) => Object.hasOwn(labels, key) && value);
  const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
    queryKey: ["menu", params.toString()],
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams(params);
      const [, field, order] = sorts[sort];
      query.set("sort", field);
      query.set("order", order);
      query.set("limit", "9");
      query.set("facets", "1");
      return (await axios.get(import.meta.env.VITE_SERVER_URL + "/meals", { params: query, signal })).data;
    },
    placeholderData: previous => previous,
    retry: 1,
    refetchInterval: params.has("open") ? 30000 : false,
    staleTime: 30000,
  });
  const loading = isPending || isPlaceholderData;

  function apply(next) {
    next.delete("page");
    setParams(next);
  }
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    apply(next);
  }
  function pageLink(n) {
    const next = new URLSearchParams(params);
    next.set("page", n);
    return "?" + next;
  }
  function clearFilters() {
    const next = new URLSearchParams();
    if (sort !== "createdAt") next.set("sort", sort);
    apply(next);
  }

  return (
    <main className="min-h-screen px-4 py-6 text-gray-950 sm:px-7 sm:py-9 dark:text-gray-100">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-orange-50 p-5 sm:p-7 dark:bg-gray-800">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-orange-800 dark:text-orange-300">Local kitchens</p>
          <h1 className="text-3xl tracking-tight sm:text-4xl">Explore meals</h1>
        </div>
        <MealSearch key={params.get("search") || ""} params={params} onSearch={value => update("search", value)} />
      </header>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-5 lg:grid-rows-[max-content_1fr] lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-6">
        <MenuFilters params={params} data={data} apply={apply} />
        <label className="flex min-w-0 items-center justify-end gap-3">
          <span className="sr-only text-sm font-semibold sm:not-sr-only">Sort by</span>
          <select value={sort} onChange={e => update("sort", e.target.value)}
            className="min-h-12 w-full min-w-0 max-w-56 rounded-xl border border-gray-300 bg-white px-2 text-sm font-semibold dark:border-gray-600 dark:bg-gray-800">
            {Object.entries(sorts).map(([value, [name]]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        <section aria-label="Meal results" className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span role="status" className="mr-2 font-semibold">
              {loading ? "Finding meals..." : isError ? "Unable to load meals" : data.totalItems === 1 ? "1 meal found" : data.totalItems + " meals found"}
            </span>
            {chips.map(([key, value], i) => (
              <button key={key + i} aria-label={"Remove " + labels[key](value)}
                className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-orange-100 px-3 py-2 text-sm font-semibold text-orange-950 hover:bg-orange-200 dark:bg-orange-950 dark:text-orange-100"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete(key, value);
                  apply(next);
                }}>
                <span className="[overflow-wrap:anywhere]">{labels[key](value)}</span><FaTimes className="shrink-0" />
              </button>
            ))}
            {!!chips.length && <button className="min-h-11 px-2 text-sm font-semibold underline" onClick={clearFilters}>Clear all</button>}
          </div>
          {isError ? (
            <div role="alert">Check your filters and connection. <button className="underline" onClick={() => refetch()}>Try again</button> <Link to="/meals" className="underline">Reset menu</Link></div>
          ) : !loading && !data.meals.length ? (
            <div className="rounded-3xl bg-gray-50 px-4 py-16 text-center dark:bg-gray-800">
              <h2 className="text-2xl">No meals found</h2>
              <p className="mb-6 mt-2">Try a different dish or widen your filters.</p>
              <Link to="/meals" className={action}>Browse all meals</Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
              {loading ? Array.from({ length: 6 }, (_, i) => <MealCardSkeleton key={i} />)
                : data.meals.map(meal => <MealCard key={meal._id} meal={meal} />)}
            </div>
          )}
          {!loading && data?.totalPages > 1 && (
            <nav aria-label="Meal pages" className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {page > 1 && <Link className={action} to={pageLink(page - 1)}>Previous</Link>}
              <span>{page} / {data.totalPages}</span>
              {page < data.totalPages && <Link className={action} to={pageLink(page + 1)}>Next</Link>}
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
