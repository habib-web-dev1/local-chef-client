import ChefBadge from "../Components/Shared/ChefBadge";
import { Availability } from "../Components/Shared/Availability";
import ReviewList from "../Components/Shared/ReviewList";
import ReviewPhotos from "../Components/Shared/ReviewPhotos";
import { AddToCart } from "../Components/Shared/CartActions";
import { MealGallery, MealLabels, MealPrice, MealTerms } from "../Components/Shared/MealOptions";
import { Link, useParams } from "react-router";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaArrowLeft, FaShoppingBag } from "react-icons/fa";
import { remember } from "../Hooks/recent";
import { useEffect, useState } from "react";
import axios from "axios";
import useTitle from "../Hooks/useTitle";
import useAuth from "../Hooks/useAuth";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import MealCard from "../Components/Shared/MealCard";
import { MealFacts } from "../Components/Shared/MealParts";

const server = import.meta.env.VITE_SERVER_URL;
const action = "inline-flex items-center justify-center gap-3 rounded-xl bg-orange-700 px-6 py-4 font-semibold text-white hover:bg-orange-800 disabled:opacity-60";
const field = "mt-2 block w-full rounded-xl border border-gray-300 bg-white p-3 font-normal dark:border-gray-600 dark:bg-gray-900";

function Reviews({ meal }) {
  const { user, dbUser } = useAuth();
  const api = useAxiosSecure();
  const cache = useQueryClient();
  const [photos,setPhotos] = useState([]);
  const [processing,setProcessing] = useState(false);
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["meal-reviews", meal._id],
    queryFn: async ({ signal }) => (await axios.get(server + "/reviews/meal/" + meal._id, { signal })).data,
  });

  async function submit({ rating, comment }) {
    if (!comment.trim()) return setNotice("Please write a review before submitting.");
    setNotice("");
    try {
      await api.post("/reviews", { photos, mealId: meal._id, rating: Number(rating), comment: comment.trim() });
      reset();
      setPhotos([]);
      setNotice("Thanks for sharing your review.");
      await cache.invalidateQueries();
    } catch (error) {
      setNotice(error.response?.data?.message || "Unable to post your review. Please try again.");
    }
  }

  return (
    <section className="grid items-start gap-8 border-y border-gray-200 py-10 dark:border-gray-700 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="min-w-0 rounded-3xl bg-orange-50 p-5 dark:bg-gray-800 sm:p-7">
        <h2 className="text-2xl">Write a review</h2>
        {!user ? <Link to="/login" state={{ from: { pathname: "/meal/" + meal._id } }} className={action + " mt-4"}>
          Sign in to review
        </Link> : dbUser?.status === "fraud" ? <p className="mt-4">Your account is restricted from posting reviews.</p> : (
          <form onSubmit={handleSubmit(submit)} className="mt-5 grid gap-4">
            <label className="font-semibold">Rating
              <select required defaultValue="" className={field} {...register("rating")}>
                <option value="" disabled>Choose a rating</option>
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} {n === 1 ? "star" : "stars"}</option>)}
              </select>
            </label>
            <label className="font-semibold">Your experience
              <textarea maxLength={2000} required rows={4} className={field} placeholder="How was the food?" {...register("comment")} />
            </label>
            <ReviewPhotos photos={photos} setPhotos={setPhotos} busy={processing} setBusy={setProcessing}/>
            <button className={action} disabled={isSubmitting || processing}>{isSubmitting ? "Posting..." : "Post review"}</button>
            {notice && <p role="status">{notice}</p>}
          </form>
        )}
      </div>
      <div className="min-w-0">
        <h2 className="text-2xl">Customer reviews ({meal.reviewsCount})</h2>
        {isError ? <button className="mt-4 underline" onClick={() => refetch()}>Retry loading reviews</button>
          : isPending ? <p role="status">Loading reviews...</p>
          : !data.length ? <p className="mt-4">No reviews yet. Be the first to share your experience.</p>
          : <ReviewList rows={data}/>}
      </div>
    </section>
  );
}

export default function MealDetails() {
  const { id } = useParams();
  const { data: meal, isPending, refetch, error } = useQuery({
    queryKey: ["dish", id],
    queryFn: async ({ signal }) => (await axios.get(server + "/meals/" + id, { signal })).data,
    retry: 1,
  });
  useTitle(meal?.foodName || "Meal details");
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && meal?._id === id) remember(user?.uid, id);
  }, [id, loading, meal?._id, user?.uid]);
  const category = meal?.category;
  const { data: related = [] } = useQuery({
    queryKey: ["related", id, category],
    enabled: Boolean(category),
    queryFn: async ({ signal }) => {
      const { data } = await axios.get(server + "/meals", { params: { category, limit: 4 }, signal });
      return data.meals.filter(item => item._id !== id).slice(0, 3);
    },
  });
  if (isPending) return <p role="status" className="py-24 text-center">Loading meal...</p>;
  if (!meal) return (
    <main className="grid justify-items-center gap-5 py-24">
      <h1 className="text-2xl">{error?.response?.status === 404 ? "Meal not found" : "Could not load meal"}</h1>
      <button className={action} onClick={() => refetch()}>Retry</button>
      <Link to="/meals" className="underline">Browse meals</Link>
    </main>
  );

  const chef = meal.storeName || meal.chef?.name || meal.chefName;
  const available = meal.stock !== 0 && (!meal.status || meal.status === "available") && Number.isFinite(meal.price);
  const ingredients = Array.isArray(meal.ingredients) ? meal.ingredients.filter(Boolean) : [];
  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-14 pt-5 text-gray-950 dark:text-white sm:px-8 lg:px-12 [overflow-wrap:anywhere]">
      <Link to="/meals" className="inline-flex items-center gap-2 py-3 font-semibold text-orange-800 dark:text-orange-300">
        <FaArrowLeft aria-hidden /> All meals
      </Link>
      <section className="grid items-start gap-6 lg:grid-cols-2 lg:gap-12">
        <MealGallery key={meal._id} meal={meal} />
        <div className="min-w-0 space-y-5 lg:py-4">
          {category && <Link className="inline-block rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold capitalize text-orange-900" to={"/meals?category=" + encodeURIComponent(category)}>{category}</Link>}
          <h1 className="text-3xl tracking-tight sm:text-4xl xl:text-5xl">{meal.foodName}</h1>
          <ChefBadge id={meal.storeId} until={meal.verifiedUntil} detail/>
          <Availability id={meal.storeId}/>
          {chef && <p>Prepared by <Link className="font-semibold underline underline-offset-4" to={meal.storeId ? "/chefs/" + meal.storeId : "/meals?chef=" + encodeURIComponent(chef)}>{chef}</Link></p>}
          {meal.storeId && <Link className="inline-flex min-h-11 items-center font-semibold underline" to={"/dashboard/messages?store=" + meal.storeId}>Message chef</Link>}
          <MealFacts meal={meal} />
          <MealTerms meal={meal} />
          {!!meal.deliveryZones?.length && <p className="text-sm [overflow-wrap:anywhere]"><strong>Delivery areas</strong> {meal.deliveryZones.join(", ")}</p>}
          {meal.description && <p className="leading-relaxed text-gray-700 dark:text-gray-200">{meal.description}</p>}
          <MealLabels meal={meal} />
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-orange-50 p-4 dark:bg-gray-800">
            <span className="text-3xl"><MealPrice meal={meal} /></span>
            {available && <AddToCart meal={meal} />}
            {available ? <Link to={"/order/" + id} state={{ meal }} className={action}>
              <FaShoppingBag aria-hidden /> Order now
            </Link> : <p>Currently unavailable</p>}
          </div>
          <h2 className="text-lg">Ingredients</h2>
          {ingredients.length ? <ul className="flex flex-wrap gap-2">
            {ingredients.map((item, index) => <li key={index} className="rounded-full border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600">{item}</li>)}
          </ul> : <p>Ingredients have not been listed.</p>}
        </div>
      </section>
      <Reviews key={id} meal={meal} />
      {related.length > 0 && <section>
        <h2 className="mb-6 text-2xl">More meals for {category}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {related.map(item => <MealCard key={item._id} meal={item} />)}
        </div>
      </section>}
    </main>
  );
}
