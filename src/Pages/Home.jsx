import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import HeroSection from "../Components/Shared/HeroSection";
import CategoryNav from "../Components/Shared/CategoryNav";
import { PersonalMenu, Trends } from "../Components/Shared/Discovery";
import DailyMeals from "../Components/Shared/DailyMeals";
import StatisticsSection from "../Components/Shared/StatisticsSection";
import CustomerReviews from "../Components/Shared/CustomerReviews";
import TopChefs from "../Components/Shared/TopChefs";
import HowItWorks from "../Components/Shared/HowItWorks";
import FAQSection from "../Components/Shared/FAQSection";
import NewsletterSection from "../Components/Shared/NewsletterSection";
import CTASection from "../Components/Shared/CTASection";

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
      <Helmet>
        <title>LocalChef Bazaar | Discover home-cooked meals</title>
        <meta name="description" content="Browse local chefs, explore popular meals and discover new dishes for breakfast, lunch and dinner." />
      </Helmet>
      <main className="min-h-screen dark:text-white">
        <div className="space-y-9 px-4 pt-5 sm:px-8 sm:pt-7 lg:space-y-12">
          <HeroSection featured={featured} />
          {isError && <p role="status" className="text-center">Could not load featured meals. <button className="underline" onClick={() => refetch()}>Retry</button></p>}
          <CategoryNav categories={data?.categories} />
          <PersonalMenu />
          {data && <Trends meals={data.trending || []} />}
          <DailyMeals data={data} loading={isPending} />
        </div>
        <TopChefs />
        <StatisticsSection />
        <CustomerReviews />
        <HowItWorks />
        <FAQSection />
        <NewsletterSection />
        <CTASection />
      </main>
    </>
  );
}
