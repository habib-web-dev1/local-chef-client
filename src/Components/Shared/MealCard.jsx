import ChefBadge from "./ChefBadge";
import { Availability } from "./Availability";
import { AddToCart } from "./CartActions";
import { MealLabels, MealPrice, MealTerms } from "./MealOptions";
import { Link } from "react-router";
import { FaArrowRight } from "react-icons/fa";
import { FavoriteButton, MealFacts, MealPhoto } from "./MealParts";

export default function MealCard({ meal, horizontal = false }) {
  const path = "/meal/" + meal._id;
  const chef = meal.storeName || meal.chef?.name || meal.chefName;
  const available = meal.stock !== 0 && (!meal.status || meal.status === "available");
  const layout = horizontal ? "@[32rem]:flex-row" : "";
  const media = horizontal ? "@[32rem]:aspect-auto @[32rem]:w-2/5 @[32rem]:shrink-0" : "";
  return (
    <article className={`${layout} group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:text-white [overflow-wrap:anywhere]`}>
      <div className={`${media} relative aspect-[4/3] overflow-hidden bg-orange-50`}>
        <Link to={path} className="absolute inset-0 block size-full focus-visible:outline-offset-[-4px]"><MealPhoto meal={meal} /></Link>
        <div className="absolute right-3 top-3"><FavoriteButton meal={meal} /></div>
        {(!available || meal.category) && <span className="pointer-events-none absolute bottom-3 left-3 max-w-[85%] rounded-full bg-gray-950/85 px-3 py-1.5 text-xs font-semibold capitalize text-white">
          {available ? meal.category : "Unavailable"}
        </span>}
      </div>
      <div className="flex min-w-0 grow flex-col gap-3 p-5">
        <div>
          <h3 className="text-xl tracking-tight"><Link className="line-clamp-2 hover:underline" title={meal.foodName} to={path}>{meal.foodName}</Link></h3>
          {chef && <p className="mt-1 truncate text-sm text-gray-600 dark:text-gray-300" title={chef}>By {meal.storeId ? <Link className="underline underline-offset-2" to={"/chefs/" + meal.storeId}>{chef}</Link> : chef}</p>}
        </div>
        <ChefBadge id={meal.storeId} until={meal.verifiedUntil}/>
        {available && <Availability id={meal.storeId} />}
        <MealLabels meal={meal} compact />
        {meal.description && <p className="line-clamp-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{meal.description}</p>}
        <div className="mt-auto pt-1"><MealFacts meal={meal} /><MealTerms meal={meal} /></div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 dark:border-gray-700">
          <span className="text-xl font-bold tabular-nums"><MealPrice meal={meal} /></span>
          {available && <AddToCart meal={meal} />}
          <Link to={path} aria-label={"View details for " + meal.foodName}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-800">
            View details <FaArrowRight aria-hidden size={12} />
          </Link>
        </div>
      </div>
    </article>
  );
}
