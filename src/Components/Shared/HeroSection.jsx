import { Form, Link } from "react-router";
import { FaArrowRight, FaSearch, FaUtensils } from "react-icons/fa";
import { MealPhoto } from "./MealParts";

export default function HeroSection({ featured }) {
  return (
    <header className="grid overflow-hidden rounded-[1.75rem] bg-orange-50 dark:bg-gray-800 md:grid-cols-2">
      <div className="min-w-0 self-center p-5 sm:p-8 lg:p-12">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-orange-800 dark:text-orange-300">
          <FaUtensils aria-hidden /> Local kitchens
        </p>
        <h1 className="kitchen-title mt-4 text-gray-950 dark:text-white">
          Home cooking,<br /><em className="text-orange-700 dark:text-orange-400">delivered.</em>
        </h1>
        <p className="mt-4 max-w-sm leading-relaxed text-gray-700 dark:text-gray-200">
          Explore local menus and find your next meal, from breakfast to dinner.
        </p>
        <Form action="/meals" role="search" className="mt-6 flex items-center gap-3 rounded-full border border-orange-100 bg-white p-1.5 pl-4 shadow-sm focus-within:ring-2 focus-within:ring-orange-600">
          <FaSearch className="shrink-0 text-gray-500" aria-hidden />
          <input type="search" name="search" aria-label="Search meals" placeholder="Search dishes" className="min-w-0 flex-1 text-gray-950 [color-scheme:light]" />
          <button aria-label="Find meals" className="grid size-12 shrink-0 place-items-center rounded-full bg-orange-700 text-white hover:bg-orange-800">
            <FaArrowRight />
          </button>
        </Form>
        <Link to="/meals" className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-orange-800 hover:underline dark:text-orange-300">
          Browse all meals <FaArrowRight size={12} />
        </Link>
      </div>
      <div className="relative min-w-0 aspect-[16/9] md:aspect-auto md:min-h-80">
        {featured ? (
          <Link to={"/meal/" + featured._id} className="group absolute inset-0 overflow-hidden focus-visible:outline-offset-[-4px]">
            <MealPhoto meal={featured} eager />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-5 pt-14 text-white sm:p-7 sm:pt-20">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest text-orange-200">Featured dish</p>
                <p className="mt-1 line-clamp-2 text-xl font-bold tracking-tight [overflow-wrap:anywhere] lg:text-3xl">{featured.foodName}</p>
              </div>
              {Number.isFinite(featured.price) && <span className="font-bold tabular-nums sm:text-xl">${featured.price.toFixed(2)}</span>}
            </div>
          </Link>
        ) : <div className="absolute inset-0 grid place-items-center bg-orange-100 text-6xl text-orange-700"><FaUtensils aria-hidden /></div>}
      </div>
    </header>
  );
}
