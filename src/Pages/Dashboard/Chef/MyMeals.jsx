import { useQueryClient } from "@tanstack/react-query";
import { MealPhoto } from "../../../Components/Shared/MealParts";
import { MealPrice, MealTerms } from "../../../Components/Shared/MealOptions";
import { useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import {
  FaUtensils,
  FaStar,
  FaClock,
  FaTrashAlt,
  FaEdit,
  FaAngleLeft,
  FaAngleRight,
} from "react-icons/fa";
import Swal from "sweetalert2";
import useTitle from "../../../Hooks/useTitle";
import { Link } from "react-router";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";

const ITEMS_PER_PAGE = 10;

const MyMeals = () => {
  useTitle("My Meals");
  const cache = useQueryClient();
  const [meals, setMeals] = useState([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const axiosSecure = useAxiosSecure();

  useEffect(() => {
    const fetchMyMeals = async () => {
      try {
        const res = await axiosSecure.get("/meals/my-meals");
        setMeals(res.data);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchMyMeals();
  }, [axiosSecure]);

  // --- PAGINATION LOGIC ---
  const totalPages = Math.ceil(meals.length / ITEMS_PER_PAGE);
  const currentMeals = meals.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleDelete = (id, name) => {
    Swal.fire({
      titleText: "Delete " + name + "?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await axiosSecure.delete(`/meals/${id}`);

          if (res.data.success) {
            const remaining = meals.filter(meal => meal._id !== id);
            setMeals(remaining);
            cache.invalidateQueries();
            setCurrentPage(page => Math.max(1, Math.min(page, Math.ceil(remaining.length / ITEMS_PER_PAGE))));
            Swal.fire("Deleted!", "Your meal has been removed.", "success");
          }
        } catch (error) {
          console.error("Delete error:", error);
          Swal.fire(
            "Error",
            "Failed to delete meal. You might not have permission.",
            "error"
          );
        }
      }
    });
  };
  if (failed) return <p role="alert">Your menu could not load. <button className="underline" onClick={() => window.location.reload()}>Retry</button></p>;
  if (loading)
    return (
      <div className="text-center py-20 dark:text-white">
        Loading your menu...
      </div>
    );

  return (
    <Motion.div
      className="py-4 min-h-[50vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">My meals ({meals.length})</h1>
        <Link to="/dashboard/create-meals" className="inline-flex min-h-11 items-center rounded-xl bg-orange-700 px-4 font-semibold text-white">Create meal</Link>
      </header>

      {meals.length === 0 ? (
        <div className="text-center p-10 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
          <h3 className="text-2xl font-semibold dark:text-white">
            No Meals Listed
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Start by creating your first meal!
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-5">
            {currentMeals.map((meal) => (
              <Motion.div
                key={meal._id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/9] overflow-hidden"><MealPhoto meal={meal} /></div>
                <div className="p-5 flex-grow space-y-3">
                  <h3 className="text-xl font-bold dark:text-white">
                    {meal.foodName}
                  </h3>
                  <MealTerms meal={meal} />
                  <div className="flex flex-wrap gap-2 justify-between items-center text-sm">
                    <p className="flex items-center text-amber-700 dark:text-amber-300">
                      <FaStar className="mr-1" />{" "}
                      {meal.reviewsCount ? Number(meal.rating).toFixed(1) : "Not yet rated"}
                    </p>
                    <p className="text-lg font-extrabold text-green-700 dark:text-green-400">
                      <MealPrice meal={meal} />
                    </p>
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300 pt-2 border-t dark:border-gray-700">
                    <p className="flex items-center">
                      <FaClock className="mr-2 text-orange-500" />{" "}
                      {meal.estimatedDeliveryTime}
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 flex justify-between space-x-3">
                  <Link
                    to={`/dashboard/update-meal/${meal._id}`}
                    className="min-h-11 flex-1 flex justify-center items-center py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition"
                  >
                    <FaEdit className="mr-2" /> Update
                  </Link>
                  <button
                    aria-label={`Delete ${meal.foodName}`}
                    onClick={() => handleDelete(meal._id, meal.foodName)}
                    className="min-h-11 min-w-11 p-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition"
                  >
                    <FaTrashAlt />
                  </button>
                </div>
              </Motion.div>
            ))}
          </div>

          {/* Pagination Component */}
          {totalPages > 1 && (
            <nav aria-label="Menu pages" className="flex flex-wrap justify-center items-center mt-8 gap-3">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}
                className="flex items-center rounded-xl px-3 py-3 bg-orange-700 text-white disabled:opacity-50">
                <FaAngleLeft /> Previous
              </button>
              <span aria-live="polite">{currentPage} / {totalPages}</span>
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}
                className="flex items-center rounded-xl px-3 py-3 bg-orange-700 text-white disabled:opacity-50">
                Next <FaAngleRight />
              </button>
            </nav>
          )}
        </>
      )}
    </Motion.div>
  );
};

export default MyMeals;
