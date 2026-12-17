import React from "react";

import HeroSection from "../Components/Shared/HeroSection";
import FeaturesSection from "../Components/Shared/FeaturesSection";
import HowItWorks from "../Components/Shared/HowItWorks";
import DailyMeals from "../Components/Shared/DailyMeals";
import StatisticsSection from "../Components/Shared/StatisticsSection";
import CustomerReviews from "../Components/Shared/CustomerReviews";
import TopChefs from "../Components/Shared/TopChefs";
import FAQSection from "../Components/Shared/FAQSection";
import NewsletterSection from "../Components/Shared/NewsletterSection";
import CTASection from "../Components/Shared/CTASection";
import { Helmet } from "react-helmet-async";

const Home = () => {
  return (
    <>
      <Helmet>
        {/* Dynamic Title Requirement */}
        <title>Home | LocalChefBazaar - Homemade Meals Delivered</title>
        <meta
          name="description"
          content="Discover fresh, affordable, home-cooked food made by local chefs in your neighborhood. Order authentic homemade meals delivered to your door."
        />
      </Helmet>

      <main className="min-h-screen">
        <HeroSection />
        <DailyMeals />

        <FeaturesSection />

        <HowItWorks />

        <StatisticsSection />

        <CustomerReviews />

        <TopChefs />

        <FAQSection />

        <NewsletterSection />

        <CTASection />
      </main>
    </>
  );
};

export default Home;
