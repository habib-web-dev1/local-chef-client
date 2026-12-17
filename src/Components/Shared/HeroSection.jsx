import { Link } from "react-router";
import { FaArrowRight, FaSearch } from "react-icons/fa";

export default function HeroSection() {
  return (
    <section className="bg-white dark:bg-gray-900 px-4 sm:px-8 pt-6">
      <div className="grid md:grid-cols-2 overflow-hidden rounded-3xl bg-orange-50 dark:bg-gray-800">
        <div className="p-6 sm:p-10 lg:p-14 self-center">
          <p className="text-xs font-bold tracking-[.19em] uppercase text-orange-800 dark:text-orange-300">
            From local kitchens
          </p>
          <h1 className="kitchen-title mt-5 text-gray-950 dark:text-white">
            Home cooking,<br />
            <em className="text-orange-700 dark:text-orange-400">delivered.</em>
          </h1>
          <p className="mt-5 max-w-sm text-gray-700 dark:text-gray-200">
            Find your favorite dishes and discover the home chefs cooking in your neighborhood.
          </p>
          <form action="/meals" role="search" className="mt-7 flex items-center gap-3 bg-white shadow-sm rounded-full pl-5 p-1.5 focus-within:ring-2 ring-orange-600">
            <FaSearch className="text-gray-500 shrink-0" />
            <input name="search" aria-label="Search meals" placeholder="Try chicken biryani" className="outline-none min-w-0 flex-1 text-gray-950" />
            <button aria-label="Search meals" className="rounded-full p-4 bg-orange-700 hover:bg-orange-800 text-white">
              <FaArrowRight />
            </button>
          </form>
          <Link to="/meals" className="mt-5 inline-flex items-center gap-2 font-semibold text-orange-800 dark:text-orange-300 hover:underline">
            Browse all meals <FaArrowRight size={12} />
          </Link>
        </div>
        <div className="relative h-52 md:h-auto">
          <img src="https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?auto=format&fit=crop&w=1200&q=85"
            alt="Freshly baked pizza with herbs" fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover" />
        </div>
      </div>
    </section>
  );
}
