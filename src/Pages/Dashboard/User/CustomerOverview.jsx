import { FaClipboardList, FaClock, FaWallet } from "react-icons/fa";
import { useOverview } from "../useOverview";
import Overview, { OrderRows } from "../Overview";
import { useAuth } from "../../../context/AuthContext";

export default function CustomerOverview() {
  const { user, dbUser } = useAuth();
  const query = useOverview("/orders/my-orders");
  const orders = query.data || [];
  const name = (dbUser?.displayName || user.displayName || "").split(" ")[0];
  return (
    <Overview title={name ? "Welcome, " + name : "Your orders"} query={query}
      action={["Explore meals", "/meals"]}
      links={[["My rewards", "rewards"], ["My orders", "my-orders"], ["Favorites", "favorite-meals"], ["Reviews", "my-reviews"]]}
      metrics={[
        ["Total orders", orders.length, FaClipboardList],
        ["In progress", orders.filter(o => !["delivered", "cancelled"].includes(o.status)).length, FaClock],
        ["Awaiting payment", orders.filter(o => o.payment?.status === "unpaid" && o.status !== "cancelled").length, FaWallet],
      ]}
      heading="Recent orders">
      {orders.length ? <OrderRows orders={orders} /> : <li>Your first order will appear here.</li>}
    </Overview>
  );
}
