import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { motion as Motion } from "framer-motion";
import { Link } from "react-router";
import { FaArrowRight } from "react-icons/fa";
import MealCard from "./MealCard";
import { MealCardSkeleton } from "../UI/SkeletonLoader";

const DailyMeals = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["dailyMeals"],
    queryFn: async () => {
      const res = await axios.get(
        `${
          import.meta.env.VITE_SERVER_URL
        }/meals?limit=8&sort=createdAt&order=desc`
      );

      return res.data.meals;
    },
  });

  if (error) {
    return (
      <section className="py-10 sm:py-12 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-10 text-red-500 font-bold">
            Meals are unavailable right now. <button className="underline" onClick={() => refetch()}>Try again</button>
          </div>
        </div>
      </section>
    );
  }

  const meals = Array.isArray(data) ? data : [];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 30, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  return (
    <section className="py-10 sm:py-12 bg-white dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl tracking-tight text-gray-900 dark:text-white mb-7">Fresh from the kitchen</h2>

        {/* Meals Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 justify-items-center">
            {Array.from({ length: 8 }).map((_, index) => (
              <MealCardSkeleton key={index} />
            ))}
          </div>
        ) : (
          <Motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 mb-12"
          >
            {meals.length > 0 ? (
              meals.map((meal) => (
                <Motion.div className="grid min-w-0" key={meal._id} variants={itemVariants}>
                  <MealCard meal={meal} />
                </Motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  No meals available at the moment. Check back soon!
                </p>
              </div>
            )}
          </Motion.div>
        )}

        {/* Call to Action */}
        {meals.length > 0 && (
          <Motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-center"
          >
            <Link to="/meals" className="inline-flex items-center gap-3 rounded-full bg-orange-700 hover:bg-orange-800 px-6 py-3 font-semibold text-white">
              View all meals <FaArrowRight />
            </Link>
          </Motion.div>
        )}
      </div>
    </section>
  );
};

export default DailyMeals;
