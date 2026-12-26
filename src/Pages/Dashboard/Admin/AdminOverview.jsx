import { FaUsers, FaUtensils, FaWallet } from "react-icons/fa";
import Overview from "../Overview";
import { money, useOverview } from "../useOverview";

export default function AdminOverview() {
  const query = useOverview("/admin/stats");
  const stats = query.data;
  const statuses = [...(stats?.orderStatusData || [])].sort((a, b) => b.value - a.value);
  const total = statuses.reduce((sum, item) => sum + item.value, 0);

  return (
    <Overview title="Platform activity" query={query}
      action={["Review requests", "manage-requests"]}
      links={[["Moderate reviews", "moderation"], ["Manage users", "manage-users"], ["Finance", "finance"], ["Platform statistics", "platform-stats"]]}
      metrics={[
        ["Users", stats?.users, FaUsers],
        ["Meals", stats?.meals, FaUtensils],
        ["Paid orders (incl. tests)", money(stats?.revenue), FaWallet],
      ]}
      heading={"Order breakdown (" + total + ")"}>
      {statuses.map(({ name, value }) => (
        <li key={name} className="py-4">
          <div className="flex justify-between items-center mb-2">
            <span className="capitalize font-medium">{name?.replaceAll("_", " ") || "Unknown"}</span>
            <span className="tabular-nums">{value} ({Math.round(100 * value / total)}%)</span>
          </div>
          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-orange-600 rounded-full" style={{ width: 100 * value / total + "%" }} />
          </div>
        </li>
      ))}
      {!total && <li>No orders recorded yet.</li>}
    </Overview>
  );
}
