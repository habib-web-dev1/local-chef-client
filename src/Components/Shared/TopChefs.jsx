import ChefBadge from "./ChefBadge";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { FaStar, FaUser } from "react-icons/fa";

export default function TopChefs() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["top-chefs"],
    queryFn: async ({ signal }) => (await axios.get(
      import.meta.env.VITE_SERVER_URL + "/users/top-chefs", { signal }
    )).data,
  });
  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><h2 className="text-3xl tracking-tight dark:text-white">Meet the chefs</h2><Link className="py-2 font-bold text-orange-800 underline dark:text-orange-300" to="/chefs">View all chefs</Link></div>
      {isError ? <button onClick={() => refetch()} className="underline">Retry loading chefs</button>
        : isPending ? <p role="status">Loading chefs...</p>
        : data.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.map(chef => (
              <article key={chef._id} className="flex flex-col items-center gap-3 rounded-3xl border border-gray-200 bg-white p-5 text-center dark:border-gray-700 dark:bg-gray-800">
                <div className="grid size-20 place-items-center overflow-hidden rounded-full bg-orange-100 text-orange-700">
                  {chef.photoURL ? <img className="size-full object-cover" src={chef.photoURL} loading="lazy" alt="" /> : <FaUser />}
                </div>
                <h3 className="text-xl [overflow-wrap:anywhere]">{chef.displayName}</h3>
                <ChefBadge id={chef._id} until={chef.verifiedUntil}/>
                <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  {chef.totalMeals} {chef.totalMeals === 1 ? "meal" : "meals"}
                  {chef.reviewsCount ? <><FaStar className="text-amber-500" />{chef.rating.toFixed(1)} ({chef.reviewsCount})</> : " / Not yet rated"}
                </p>
                <Link to={"/chefs/" + chef._id} className="mt-auto rounded-xl bg-orange-700 px-5 py-3 font-semibold text-white hover:bg-orange-800">Visit kitchen</Link>
              </article>
            ))}
          </div>
        ) : <p>No menus available yet.</p>}
    </section>
  );
}
