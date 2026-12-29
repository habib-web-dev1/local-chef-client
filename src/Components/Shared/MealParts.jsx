import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { FaHeart, FaRegHeart, FaStar, FaUtensils, FaClock } from "react-icons/fa";
import Swal from "sweetalert2";
import useAuth from "../../Hooks/useAuth";
import useAxiosSecure from "../../Hooks/useAxiosSecure";

export function MealPhoto({ meal, eager = false }) {
  const [failed, setFailed] = useState(null);
  if (!meal.foodImage || failed === meal.foodImage) {
    return <div className="grid h-full place-content-center gap-3 bg-orange-50 text-center text-orange-800">
      <FaUtensils aria-hidden className="mx-auto text-3xl" />Photo unavailable
    </div>;
  }
  return <img src={meal.foodImage} alt={meal.foodName} fetchPriority={eager ? "high" : "auto"} decoding="async" loading={eager ? "eager" : "lazy"}
    onError={() => setFailed(meal.foodImage)}
    className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />;
}

export function FavoriteButton({ meal }) {
  const { user } = useAuth();
  const api = useAxiosSecure();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const queryKey = ["meal-favorites", user?.uid];
  const favorites = useQuery({
    queryKey, enabled: Boolean(user), staleTime: 30000, retry: 1,
    queryFn: async ({ signal }) => (await api.get("/favorites", { signal })).data,
  });
  const saved = favorites.data?.some(item => item._id === meal._id) ?? false;
  const toggle = useMutation({
    mutationFn: () => saved ? api.delete("/favorites/" + meal._id) : api.post("/favorites", { mealId: meal._id }),
    onSettled: () => Promise.all([cache.invalidateQueries({ queryKey }), cache.invalidateQueries({ queryKey: ["suggested", user?.uid] }), cache.invalidateQueries({ queryKey: ["discovery"] })]),
    onError: error => Swal.fire("Favorites", error.response?.data?.message || "Please try again.", "info"),
  });
  return (
    <button type="button" aria-pressed={saved} aria-label={"Favorite " + meal.foodName}
      disabled={toggle.isPending || (!!user && favorites.isLoading)}
      onClick={() => !user ? navigate("/login") : toggle.mutate()}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-lg text-gray-800 shadow-md hover:text-rose-600 disabled:opacity-70">
      {saved ? <FaHeart className="text-rose-600" /> : <FaRegHeart />}
    </button>
  );
}

export function MealFacts({ meal }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-gray-700 dark:text-gray-200">
      <span className="inline-flex items-center gap-1.5">
        <FaStar aria-hidden className="text-amber-500" />
        {meal.reviewsCount > 0 ? Number(meal.rating).toFixed(1) + " (" + meal.reviewsCount + ")" : "Not yet rated"}
      </span>
      {meal.estimatedDeliveryTime && <span className="inline-flex items-center gap-1.5">
        <FaClock aria-hidden className="text-orange-600" />{meal.estimatedDeliveryTime}
      </span>}
      {meal.portion && <span className="inline-flex items-center gap-1.5">
        <FaUtensils aria-hidden className="text-orange-600" />{meal.portion}
        {Number(meal.portion) > 0 && (Number(meal.portion) === 1 ? " serving" : " servings")}
      </span>}
    </div>
  );
}
