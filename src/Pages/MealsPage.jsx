import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import axios from "axios";
import useTitle from "../Hooks/useTitle";
import MealCard from "../Components/Shared/MealCard";
import { MealCardSkeleton } from "../Components/UI/SkeletonLoader";

const field = "block mt-2 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-3 font-normal focus:ring-2 focus:ring-orange-600";
const action = "rounded-xl bg-orange-700 hover:bg-orange-800 text-white px-5 py-3 font-semibold";

export default function MealsPage() {
  useTitle("All Meals");
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") || 1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["menu", params.toString()],
    queryFn: async ({ signal }) => {
      const query = Object.fromEntries(params);
      if (query.sort === "cheapest") {
        query.sort = "price";
        query.order = "asc";
      }
      return (await axios.get(`${import.meta.env.VITE_SERVER_URL}/meals`, {
        params: { ...query, limit: 8, facets: 1 }, signal,
      })).data;
    },
    retry: 1,
    staleTime: 30000,
  });

  function submit(event) {
    event.preventDefault();
    const form = new URLSearchParams(new FormData(event.currentTarget));
    for (const [key, value] of [...form]) {
      if (typeof value === "string" && !value.trim()) {
        form.delete(key);
      }
    }
    setParams(form);
  }

  function pageLink(number) {
    const next = new URLSearchParams(params);
    next.set("page", number);
    return "?" + next;
  }

  return (
    <main className="min-h-screen px-4 sm:px-8 py-10 text-gray-900 dark:text-gray-100">
      <h1 className="text-4xl tracking-tight mb-6">Explore meals</h1>
      <form key={params.toString()} onSubmit={submit} className="rounded-3xl bg-orange-50 dark:bg-gray-800 p-5 text-sm font-semibold">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="sm:col-span-2">Search meals
            <input className={field} type="search" name="search" placeholder="Search by dish name" defaultValue={params.get("search") || ""} />
          </label>
          <label>Sort by
            <select className={field} name="sort" defaultValue={params.get("sort") || "createdAt"}>
              <option value="createdAt">Newest first</option>
              <option value="rating">Highest rated</option>
              <option value="cheapest">Price - low to high</option>
              <option value="price">Price - high to low</option>
            </select>
          </label>
          <button className={action}>Show meals</button>
        </div>
        <details className="mt-4" open={["category","chef","minRating","minPrice","maxPrice"].some(key => params.has(key))}>
          <summary className="cursor-pointer text-orange-800 dark:text-orange-300">More filters</summary>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              ["category", "Category", data?.categories],
              ["chef", "Chef", data?.chefs],
              ["minRating", "Minimum rating", ["4","3","2","1"]],
            ].map(([key, title, options]) => (
              <label key={key}>{title}
                <select className={field} name={key} defaultValue={params.get(key) || ""}>
                  <option value="">Any</option>
                  {[...new Set([...(options || []), params.get(key)])].filter(Boolean).map(value =>
                    <option key={value} value={value}>{value}{key === "minRating" && "+ stars"}</option>
                  )}
                </select>
              </label>
            ))}
            {["minPrice", "maxPrice"].map(key => (
              <label key={key}>{key === "minPrice" ? "Minimum" : "Maximum"} price ($)
                <input className={field} type="number" min="0" step="0.01" name={key} defaultValue={params.get(key) || ""} />
              </label>
            ))}
          </div>
        </details>
      </form>
      <div className="flex justify-between py-6">
        <span role="status">{isPending ? "Finding meals..." : isError ? "Unable to load meals" : data.totalItems === 1 ? "1 meal found" : `${data.totalItems} meals found`}</span>
        <Link onClick={event => event.currentTarget.closest("form")?.reset()} className="underline" to="/meals">Reset all</Link>
      </div>
      {isError ? (
        <div role="alert">Check your price range and connection. <button className="underline" onClick={() => refetch()}>Try again</button></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isPending ? Array.from({ length: 8 }, (_, i) => <MealCardSkeleton key={i} />)
            : data.meals.map(meal => <MealCard key={meal._id} meal={meal} />)}
          {data?.meals.length === 0 && <p className="col-span-full py-12 text-center">No matches. Try another dish or widen your filters.</p>}
        </div>
      )}
      {data?.totalPages > 1 && (
        <nav aria-label="Meal pages" className="flex justify-center items-center gap-4 mt-8">
          {page > 1 && <Link className={action} to={pageLink(page - 1)}>Previous</Link>}
          <span>{page} / {data.totalPages}</span>
          {page < data.totalPages && <Link className={action} to={pageLink(page + 1)}>Next</Link>}
        </nav>
      )}
    </main>
  );
}
