import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import ReviewCard from "./ReviewCard";

export default function CustomerReviews() {
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["recent-reviews"],
    queryFn: async ({ signal }) => (await axios.get(
      import.meta.env.VITE_SERVER_URL + "/reviews", { signal }
    )).data,
  });
  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <h2 className="mb-8 text-3xl tracking-tight dark:text-white">Recent customer reviews</h2>
      {isError ? <button onClick={() => refetch()} className="underline">Retry loading reviews</button>
        : isPending ? <p role="status">Loading reviews...</p>
        : data.length ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.map(review => <ReviewCard key={review._id} review={review} />)}
        </div> : <p>No reviews yet.</p>}
    </section>
  );
}
