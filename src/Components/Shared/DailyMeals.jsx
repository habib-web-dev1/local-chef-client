import { Link } from "react-router";
import { FaArrowRight } from "react-icons/fa";
import MealCard from "./MealCard";
import { MealCardSkeleton } from "../UI/SkeletonLoader";

export default function DailyMeals({ data, loading }) {
  if (loading) return (
    <div className="grid gap-5 sm:grid-cols-2" role="status">
      <span className="sr-only">Loading popular meals and new dishes</span>
      <MealCardSkeleton />
      <MealCardSkeleton />
    </div>
  );
  if (!data) return null;
  const { popular, newest } = data;
  if (!popular.length && !newest.length) return (
    <p className="rounded-2xl bg-orange-50 p-6 text-center dark:bg-gray-800">No featured dishes yet. <Link className="underline" to="/meals">Explore all meals</Link></p>
  );
  return (
    <>
      {popular.length > 0 && (
        <section aria-labelledby="popular-heading">
          <h2 id="popular-heading" className="text-2xl tracking-tight sm:text-3xl">Popular meals</h2>
          <p className="mb-5 mt-1 text-gray-600 dark:text-gray-300">The dishes customers order most, based on confirmed orders.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            {popular.map(meal => (
              <div key={meal._id} className="min-w-0 @container">
                <MealCard meal={meal} horizontal />
              </div>
            ))}
          </div>
        </section>
      )}
      {newest.length > 0 && (
        <section aria-labelledby="new-heading">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="new-heading" className="text-2xl tracking-tight sm:text-3xl">Newly added dishes</h2>
            <Link to="/meals?sort=createdAt" className="inline-flex min-h-11 items-center gap-2 font-semibold text-orange-800 hover:underline dark:text-orange-300">
              View all meals <FaArrowRight aria-hidden size={12} />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {newest.map(meal => <MealCard key={meal._id} meal={meal} />)}
          </div>
        </section>
      )}
    </>
  );
}
