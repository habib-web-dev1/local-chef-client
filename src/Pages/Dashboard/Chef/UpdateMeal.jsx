import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";
import Swal from "sweetalert2";
import useTitle from "../../../Hooks/useTitle";

const UpdateMeal = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [meal, setMeal] = useState(null);
  const { register, handleSubmit, reset } = useForm();
  useTitle("Update Meal");

  const axios = useAxiosSecure();

  useEffect(() => {
    axios.get(`/meals/${id}`).then((res) => {
      setMeal(res.data);
      reset(res.data);
    });
  }, [id, reset, axios]);

  const onSubmit = async (data) => {
    try {
      const updatedInfo = {
        foodName: data.foodName,
        price: parseFloat(data.price),
        ingredients:
          typeof data.ingredients === "string"
            ? data.ingredients.split(",").map((i) => i.trim())
            : data.ingredients,
        estimatedDeliveryTime: data.estimatedDeliveryTime,
      };

      const res = await axios.patch(`/meals/${id}`, updatedInfo);

      if (res.data.matchedCount > 0 || res.data.success) {
        Swal.fire("Success", "Meal updated successfully!", "success");
        navigate("/dashboard/my-meals");
      } else {
        Swal.fire("Error", "Meal not found or no changes made.", "info");
      }
    } catch {
      Swal.fire("Error", "Failed to update meal.", "error");
    }
  };

  if (!meal)
    return <div className="p-20 text-center">Loading Meal Data...</div>;

  return (
    <div className="max-w-2xl mx-auto p-5 sm:p-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">
        Update Meal: {meal.foodName}
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="foodName" className="block text-sm font-medium mb-1">Food Name</label>
          <input required id="foodName"
            {...register("foodName")}
            className="w-full p-3 border border-gray-300 rounded-xl dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="price" className="block text-sm font-medium mb-1">Price ($)</label>
            <input required id="price"
              type="number" min="1" step="0.01"
              {...register("price")}
              className="w-full p-3 border border-gray-300 rounded-xl dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="estimatedDeliveryTime" className="block text-sm font-medium mb-1">
              Delivery Time
            </label>
            <input required id="estimatedDeliveryTime"
              {...register("estimatedDeliveryTime")}
              className="w-full p-3 border border-gray-300 rounded-xl dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ingredients" className="block text-sm font-medium mb-1">
            Ingredients (comma separated)
          </label>
          <textarea required id="ingredients"
            {...register("ingredients")}
            defaultValue={meal.ingredients?.join(", ")}
            className="w-full p-3 border border-gray-300 rounded-xl dark:bg-gray-700 dark:text-white"
            rows="3"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-700"
        >
          Save Changes
        </button>
      </form>
    </div>
  );
};

export default UpdateMeal;
