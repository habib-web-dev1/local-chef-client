import useAuth from "../../../Hooks/useAuth";
import { useState } from "react";
import { FaClock, FaUtensils, FaCheckCircle } from "react-icons/fa";
import Overview, { OrderRows } from "../Overview";
import { useOverview } from "../useOverview";

export default function ChefOverview() {
  const { dbUser } = useAuth();
  const query = useOverview("/orders/chef-requests");
  const [filter, setFilter] = useState("Active");
  const orders = query.data || [];
  const pending = orders.filter(order => order.status === "pending");
  const accepted = orders.filter(order => ["accepted", "processing", "out_for_delivery"].includes(order.status));
  const queues = {
    Active: [...pending, ...accepted],
    Pending: pending,
    "In progress": accepted,
    Recent: orders,
  };

  return (
    <Overview title="Your kitchen" query={query}
      action={["Manage requests", "order-requests"]}
      links={[["Add a meal", "create-meals"], ["My menu", "my-meals"], ...(dbUser?._id ? [["View storefront", "/chefs/" + dbUser._id]] : [])]}
      metrics={[
        ["Ready to accept", pending.filter(o => ["cash_due", "paid"].includes(o.payment?.status)).length, FaClock],
        ["In progress", accepted.length, FaUtensils],
        ["Delivered", orders.filter(o => o.status === "delivered").length, FaCheckCircle],
      ]}
      heading="Order queue">
      <li className="flex gap-2 flex-wrap pb-4">
        {Object.keys(queues).map(label => (
          <button key={label} onClick={() => setFilter(label)} aria-pressed={filter === label}
            className="rounded-full py-2 px-4 text-sm font-semibold bg-gray-100 dark:bg-gray-800 aria-pressed:bg-orange-700 dark:aria-pressed:bg-orange-700 aria-pressed:text-white">
            {label}
          </button>
        ))}
      </li>
      {queues[filter].length ? <OrderRows orders={queues[filter]} chef /> :
        <li className="pt-5" role="status">No orders in this queue.</li>}
    </Overview>
  );
}
