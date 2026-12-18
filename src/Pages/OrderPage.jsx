import { MealLabels, MealPrice } from "../Components/Shared/MealOptions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { motion as Motion } from "framer-motion";
import {
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaShoppingBag,
  FaCreditCard,
  FaSpinner,
  FaLock,
} from "react-icons/fa";
import useAuth from "../Hooks/useAuth";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import Swal from "sweetalert2";

const OrderPage = () => {
  const cache = useQueryClient();
  const { id } = useParams();
  const { dbUser } = useAuth(); // 🎯 Destructure dbUser here
  const navigate = useNavigate();
  const axiosSecure = useAxiosSecure();
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const { data: meal, isPending, refetch } = useQuery({
    queryKey: ["checkout", id],
    queryFn: async ({ signal }) => (await axiosSecure.get("/meals/" + id, { signal })).data,
    retry: 1,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });

  if (isPending) return <p role="status" className="p-12 text-center">Loading your meal...</p>;
  if (!meal) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <p className="text-xl font-semibold text-gray-500 italic">
          Could not load this meal. <button className="underline" onClick={() => refetch()}>Try again</button>
        </p>
        <button
          onClick={() => navigate("/meals")}
          className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
        >
          Browse Meals
        </button>
      </div>
    );
  }

  const subtotal = Math.round(meal.price * 100) * quantity;
  const fee = Math.round((meal.deliveryFee ?? 0) * 100);
  const totalPrice = ((subtotal + fee) / 100).toFixed(2);
  const unavailable = (meal.stock != null && quantity > meal.stock) ||
    (meal.status && meal.status !== "available");

  const onSubmit = async (data) => {
    // 🛡️ Extra Frontend Guard: Prevent submission if fraud
    if (dbUser?.status === "fraud") {
      Swal.fire("Access Denied", "Your account is restricted.", "error");
      return;
    }

    if (unavailable || isSubmitting) return;
    setIsSubmitting(true);
    const orderInfo = {
      mealId: meal._id,
      quantity,
      expectedTotal: Number(totalPrice),
      shippingAddress: `${data.address} | Phone: ${data.phone}`,
    };

    try {
      const res = await axiosSecure.post("/orders", orderInfo);
      if (res.data.order) {
        cache.invalidateQueries({ predicate: q => ["menu", "dish", "related", "discovery", "marketplace-summary", "meal-favorites"].includes(q.queryKey[0]) });
        await Swal.fire({
          title: "Order Placed!",
          text: "Open My Orders to pay and track delivery.",
          icon: "success",
          confirmButtonColor: "#ea580c",
        }).then(() => {
          navigate("/dashboard/my-orders");
        });
      }
    } catch (error) {
      if (error.response?.status === 409) await refetch();
      Swal.fire({
        icon: "error",
        title: "Order Failed",
        text: error.response?.data?.message || "Something went wrong.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 py-12 dark:text-white">
      <h2 className="text-3xl font-black mb-8 flex items-center gap-3 italic">
        <FaShoppingBag className="text-orange-600" /> Checkout
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* --- Order Summary --- */}
        <div className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 h-fit">
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6">
            Order Summary
          </h3>
          <div className="flex gap-4 mb-6">
            <img
              src={meal.foodImage}
              alt={meal.foodName}
              className="w-24 h-24 object-cover rounded-2xl shadow-md"
            />
            <div>
              <h4 className="font-black text-xl text-gray-900 dark:text-white">
                {meal.foodName}
              </h4>
              <p className="text-gray-400 text-xs font-bold uppercase mt-1">
                Chef: {meal.chef?.name || meal.chefName}
              </p>
              <p className="text-orange-600 font-black text-lg mt-2">
                <MealPrice meal={meal} />
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center justify-between py-4 border-y border-gray-50 dark:border-gray-700">
            <span className="font-bold text-gray-600">Select Quantity</span>
            <div className="flex items-center bg-gray-100 dark:bg-gray-900 rounded-xl p-1">
              <button
                type="button"
                aria-label="Decrease quantity" disabled={isSubmitting || quantity === 1}
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 h-8 flex items-center justify-center font-bold hover:text-orange-600"
              >
                -
              </button>
              <span className="w-10 text-center font-black">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity" disabled={isSubmitting || (meal.stock != null && quantity >= meal.stock)}
                onClick={() => setQuantity(quantity + 1)}
                className="w-8 h-8 flex items-center justify-center font-bold hover:text-orange-600"
              >
                +
              </button>
            </div>
          </div>

          {meal.stock != null && <p>{meal.stock} remaining</p>}
          {unavailable && <p role="alert">This quantity is unavailable. Reduce it or choose another dish.</p>}
          <MealLabels meal={meal} />
          <div className="space-y-2">
            <p className="flex justify-between">Subtotal <span>{"$" + (subtotal / 100).toFixed(2)}</span></p>
            <p className="flex justify-between">Delivery <span>{fee ? "$" + (fee / 100).toFixed(2) : "Free"}</span></p>
          </div>
          <div className="flex flex-wrap gap-2 justify-between items-center pt-6">
            <span className="text-lg font-bold">Grand Total</span>
            <span aria-live="polite" className="text-3xl font-black text-orange-600">
              ${totalPrice}
            </span>
          </div>
        </div>

        {/* --- Shipping Form --- */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 space-y-6"
        >
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-2">
            Delivery Details
          </h3>

          <div>
            <label htmlFor="address" className="block text-xs font-black uppercase text-gray-500 mb-2">
              Full Address
            </label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute left-4 top-4 text-gray-400" />
              <textarea id="address" autoComplete="street-address"
                {...register("address", { required: "Address is required", validate: value => !!value.trim() || "Enter a delivery address" })}
                placeholder="Street, House No, Area..."
                className="w-full pl-12 p-4 rounded-2xl border border-gray-100 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-orange-500 outline-none h-28 transition-all"
              />
            </div>
            {errors.address && (
              <p role="alert" className="text-red-500 text-xs mt-1 font-bold">
                {errors.address.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="phone" className="block text-xs font-black uppercase text-gray-500 mb-2">
              Contact Phone
            </label>
            <div className="relative">
              <FaPhoneAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                {...register("phone", { required: "Phone is required",
                  validate: value => /^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, "")) || "Enter a valid contact number" })}
                type="tel" id="phone" autoComplete="tel"
                placeholder="+880 1XXX XXXXXX"
                className="w-full pl-12 p-4 rounded-2xl border border-gray-100 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
              />
            </div>
            {errors.phone && (
              <p role="alert" className="text-red-500 text-xs mt-1 font-bold">
                {errors.phone.message}
              </p>
            )}
          </div>

          {/* 🎯 FRAUD STATUS CONDITIONAL BUTTON SECTION */}
          {dbUser?.status === "fraud" ? (
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-2xl flex items-center gap-3"
            >
              <FaLock className="text-xl shrink-0" />
              <p className="text-sm font-bold">
                Your purchasing privileges are suspended due to account
                restrictions.
              </p>
            </Motion.div>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting || Boolean(unavailable)}
              className="w-full py-5 bg-orange-600 text-white rounded-2xl font-black text-xl hover:bg-orange-700 shadow-xl shadow-orange-100 dark:shadow-none transition-all flex justify-center items-center gap-3 uppercase tracking-widest disabled:bg-gray-400"
            >
              {isSubmitting ? (
                <FaSpinner className="animate-spin" />
              ) : (
                <>
                  <FaCreditCard /> Confirm Order
                </>
              )}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export default OrderPage;
