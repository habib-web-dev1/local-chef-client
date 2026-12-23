import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaHeart, FaRegTrashAlt, FaArrowRight, FaUndo } from "react-icons/fa";
import { MealPhoto, MealFacts } from "../../../Components/Shared/MealParts";
import { MealPrice, MealTerms } from "../../../Components/Shared/MealOptions";
import useTitle from "../../../Hooks/useTitle";
import useAuth from "../../../Hooks/useAuth";
import { api } from "../../../Hooks/useAxiosSecure";

const browse = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white hover:bg-orange-800";

export default function FavoriteMeals() {
  useTitle("Favorite Meals");
  const { user } = useAuth();
  const cache = useQueryClient();
  const key = ["meal-favorites", user?.uid];
  const [removed, setRemoved] = useState(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: key, enabled: !!user, retry: 1,
    queryFn: async ({ signal }) => (await api.get("/favorites", { signal })).data,
  });
  const action = useMutation({
    mutationFn: ({ meal, undo }) => undo
      ? api.post("/favorites", { mealId: meal._id })
      : api.delete("/favorites/" + meal._id),
    onSuccess: async (_, { meal, undo }) => {
      await cache.cancelQueries({ queryKey: key });
      cache.setQueryData(key, old => {
        const rest = (old || []).filter(item => item._id !== meal._id);
        return undo ? [meal, ...rest] : rest;
      });
      setRemoved(undo ? null : meal);
      return cache.invalidateQueries({ queryKey: key });
    },
  });

  return (
    <section className="@container mx-auto max-w-5xl space-y-5 text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
            <FaHeart aria-hidden className="text-xl text-rose-600" /> My favorites
          </h1>
          {data && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            {data.length} saved {data.length === 1 ? "meal" : "meals"}
          </p>}
        </div>
        {!!data?.length && <Link className={browse} to="/meals">Browse meals <FaArrowRight aria-hidden /></Link>}
      </header>

      {removed && !data?.some(item => item._id === removed._id) &&
        <div role="status" className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
          <span>Removed {removed.foodName} from favorites.</span>
          <button disabled={action.isPending} onClick={() => action.mutate({ meal: removed, undo: true })}
            className="inline-flex min-h-11 items-center gap-2 font-bold underline disabled:opacity-60">
            <FaUndo aria-hidden /> Undo
          </button>
        </div>}
      {action.isError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900">
        Could not {action.variables.undo ? "restore" : "remove"} this meal. Please try again.
      </p>}
      {isPending ? <p role="status">Loading favorites...</p> :
        isError && !data ? <p role="alert">Could not load favorites. <button className="underline" onClick={() => refetch()}>Try again</button></p> :
        !data.length ? <div className="rounded-3xl border border-dashed border-gray-300 px-4 py-14 text-center dark:border-gray-600">
          <FaHeart aria-hidden className="mx-auto mb-4 text-3xl text-rose-500" />
          <h2 className="text-xl font-semibold">No saved meals yet</h2>
          <p className="mx-auto mb-6 mt-2 max-w-sm text-gray-600 dark:text-gray-300">Tap the heart on a meal to save it here.</p>
          <Link className={browse} to="/meals">Browse meals <FaArrowRight aria-hidden /></Link>
        </div> :
        <ul className="space-y-4">
          {data.map(meal => {
            const url = "/meal/" + meal._id;
            const removing = action.isPending && !action.variables.undo && action.variables.meal._id === meal._id;
            return <li key={meal._id} className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm @md:grid-cols-[8rem_minmax(0,1fr)] @md:gap-5 @md:p-5 @2xl:grid-cols-[9rem_minmax(0,1fr)_auto] @2xl:items-center dark:border-gray-700 dark:bg-gray-800">
              <Link to={url} className="group aspect-square overflow-hidden rounded-xl bg-orange-50">
                <MealPhoto meal={meal} />
              </Link>
              <div className="min-w-0 space-y-2">
                <h2 className="text-lg font-bold leading-snug @md:text-xl">
                  <Link className="hover:underline" to={url}>{meal.foodName}</Link>
                </h2>
                {meal.chef?.name && <p className="text-sm text-gray-600 dark:text-gray-300">{meal.chef.name}</p>}
                <MealFacts meal={meal} />
              </div>
              <div className="col-span-full flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 @2xl:col-span-1 @2xl:max-w-56 @2xl:flex-col @2xl:items-end @2xl:border-0 @2xl:pt-0 dark:border-gray-700">
                <div className="space-y-1 @2xl:text-right">
                  <MealPrice meal={meal} />
                  <MealTerms meal={meal} />
                </div>
                <button disabled={action.isPending} aria-label={"Remove " + meal.foodName + " from favorites"}
                  onClick={() => action.mutate({ meal, undo: false })}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-50 px-3 text-sm font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60 dark:bg-rose-950 dark:text-rose-200">
                  <FaRegTrashAlt aria-hidden /> {removing ? "Removing..." : "Remove"}
                </button>
              </div>
            </li>;
          })}
        </ul>}
    </section>
  );
}
