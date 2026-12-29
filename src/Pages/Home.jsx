import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import HeroSection from "../Components/Shared/HeroSection";
import CategoryNav from "../Components/Shared/CategoryNav";
import { PersonalMenu, Trends } from "../Components/Shared/Discovery";
import DailyMeals from "../Components/Shared/DailyMeals";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

const Extras = lazy(() => import("./HomeExtras"));
function More() {
  const marker = useRef(null);
  const [ready, setReady] = useState(() => !("IntersectionObserver" in window));
  useEffect(() => {
    if (ready) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setReady(true);
    }, { rootMargin: "900px" });
    observer.observe(marker.current);
    const fallback = setTimeout(() => setReady(true), 5000);
    return () => { observer.disconnect(); clearTimeout(fallback); };
  }, [ready]);
  return <div ref={marker}>{ready && <Suspense fallback={<p role="status">Loading more…</p>}><Extras /></Suspense>}</div>;
}

export default function Home() {
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: ["discovery"],
    queryFn: async ({ signal }) => (await axios.get(
      import.meta.env.VITE_SERVER_URL + "/meals/discovery", { signal }
    )).data,
    staleTime: 30000,
    retry: 1,
  });

  // Give another dish the spotlight when its photo isn't already used above the fold.
  const usedImages = new Set([
    ...(data?.categories ?? []).map(category => category.image),
    ...(data?.popular ?? []).map(meal => meal.foodImage),
  ]);
  const featured = data?.newest.find(meal => meal.foodImage && !usedImages.has(meal.foodImage))
    ?? data?.newest.find(meal => meal.foodImage)
    ?? data?.popular[0];

  return (
    <>
      <main className="min-h-screen dark:text-white">
        <div className="space-y-9 px-4 pt-5 sm:px-8 sm:pt-7 lg:space-y-12">
          <HeroSection featured={featured} />
          {isError && <p role="status" className="text-center">Could not load featured meals. <button className="underline" onClick={() => refetch()}>Retry</button></p>}
          <CategoryNav categories={data?.categories} />
          <PersonalMenu />
          {data && <Trends meals={data.trending || []} />}
          <DailyMeals data={data} loading={isPending} />
        </div>
        <More />
      </main>
    </>
  );
}
