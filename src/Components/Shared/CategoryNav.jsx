import { Link } from "react-router";
import { FaArrowRight } from "react-icons/fa";
import { MealPhoto } from "./MealParts";

const sequence = ["breakfast", "lunch", "dinner"];
function position(name) {
  const index = sequence.indexOf(name.toLowerCase());
  return index < 0 ? sequence.length : index;
}

export default function CategoryNav({ categories }) {
  if (!categories?.length) return null;
  const sorted = [...categories].sort((a, b) => position(a.name) - position(b.name));
  return (
    <nav aria-labelledby="category-title">
      <h2 id="category-title" className="mb-5 text-2xl tracking-tight sm:text-3xl">Browse by category</h2>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-5">
        {sorted.map(({ name, count, image }) => (
          <Link key={name} to={"/meals?category=" + encodeURIComponent(name)}
            className="group relative isolate flex min-h-24 min-w-0 items-end justify-between gap-2 overflow-hidden rounded-2xl bg-gray-800 p-4 text-white sm:min-h-40 lg:min-h-48 lg:p-6">
            <div className="absolute inset-0 -z-20" aria-hidden>
              <MealPhoto meal={{ foodName: name, foodImage: image }} />
            </div>
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 to-black/10" />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="text-xl font-bold capitalize tracking-tight lg:text-2xl">{name}</p>
              <p className="text-sm">{count} {count === 1 ? "dish" : "dishes"}</p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/20 ring-1 ring-white/50 transition-colors group-hover:bg-orange-700"><FaArrowRight aria-hidden /></span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
