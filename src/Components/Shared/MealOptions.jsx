import { useState } from "react";
import { FavoriteButton, MealPhoto } from "./MealParts";

export function MealGallery({ meal }) {
  const [selected, setSelected] = useState(0);
  const photos = meal.photos?.length ? meal.photos : [meal.foodImage];
  return (
    <div className="min-w-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-orange-50 lg:aspect-square">
        <MealPhoto meal={{ ...meal, foodImage: photos[selected] }} eager />
        <div className="absolute right-4 top-4"><FavoriteButton meal={meal} /></div>
      </div>
      {photos.length > 1 && <div className="mt-4 flex flex-wrap gap-3" role="group" aria-label="Meal photos">
        {photos.map((url, i) => (
          <button key={url} type="button" onClick={() => setSelected(i)}
            aria-label={"Show photo " + (i + 1) + " of " + photos.length} aria-pressed={i === selected}
            className="size-16 overflow-hidden rounded-xl aria-pressed:ring-2 aria-pressed:ring-orange-600 aria-pressed:ring-offset-2">
            <img src={url} alt="" loading="lazy" className="size-full object-cover" />
          </button>
        ))}
      </div>}
    </div>
  );
}

export function MealPrice({ meal }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-2 font-bold tabular-nums">
      {Number.isFinite(meal.price) ? "$" + meal.price.toFixed(2) : "Price unavailable"}
      {meal.discountPercent > 0 && Number.isFinite(meal.listPrice) && <>
        <del className="text-sm font-normal text-gray-600 dark:text-gray-300">${meal.listPrice.toFixed(2)}</del>
        <span className="rounded-lg bg-green-100 px-2 py-1 text-xs text-green-900">{meal.discountPercent}% off</span>
      </>}
    </span>
  );
}

export function MealTerms({ meal }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium">
      <span>{meal.deliveryFee > 0 ? "$" + meal.deliveryFee.toFixed(2) + " delivery" : "Free delivery"}</span>
      {meal.stock != null && <span className="font-bold">{meal.stock === 0 ? "Sold out" : meal.stock + " left"}</span>}
    </div>
  );
}

export function MealLabels({ meal, compact = false }) {
  const tags = [meal.cuisine, ...(meal.dietaryPreferences ?? [])].filter(Boolean);
  return (
    <>
      {tags.length > 0 && <ul className="flex flex-wrap gap-2 text-xs font-semibold">
        {(compact ? tags.slice(0, 3) : tags).map((tag, i) =>
          <li key={i} className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">{tag}</li>)}
      </ul>}
      {!compact && <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Allergens</strong>
        <p className="mt-1">{meal.allergens?.length ? meal.allergens.join(", ") : "No allergen information provided."}</p>
        <p className="mt-1">Check with the chef before ordering if you have a food allergy.</p>
      </div>}
    </>
  );
}
