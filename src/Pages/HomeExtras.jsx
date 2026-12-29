import StatisticsSection from "../Components/Shared/StatisticsSection";
import CustomerReviews from "../Components/Shared/CustomerReviews";
import TopChefs from "../Components/Shared/TopChefs";
import HowItWorks from "../Components/Shared/HowItWorks";
import FAQSection from "../Components/Shared/FAQSection";
import NewsletterSection from "../Components/Shared/NewsletterSection";
import CTASection from "../Components/Shared/CTASection";

export default function HomeExtras() {
  return <>
        <TopChefs />
        <StatisticsSection />
        <CustomerReviews />
        <HowItWorks />
        <FAQSection />
        <NewsletterSection />
        <CTASection />
  </>;
}
