import { useSearchParams } from "react-router";
import { createElement } from "react";
import { motion as Motion } from "framer-motion";
import {
  FaChartBar,
  FaUser,
  FaMoneyBillWave,
  FaTruckLoading,
  FaCheckCircle,
  FaChartPie,
  FaSpinner,
} from "react-icons/fa";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import useTitle from "../../../Hooks/useTitle";
import { money, useOverview } from "../useOverview";

const PIE_COLORS = ["#10B981", "#F59E0B", "#EF4444", "#6366F1"];

const PlatformStatistics = () => {
  useTitle("Platform Statistics");
  const [params] = useSearchParams();
  const focus = params.get("focus");

  const { data: stats, isPending, isError, refetch, dataUpdatedAt, isFetching } = useOverview("/admin/stats");
  if (isError && !stats) return <p role="alert">Statistics unavailable. <button className="underline" onClick={()=>refetch()}>Try again</button></p>;
  if (isPending)
    return (
      <div className="flex h-96 items-center justify-center">
        <FaSpinner className="animate-spin text-5xl text-orange-500" />
      </div>
    );

  return (
    <Motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6 py-4"
    >
      {(focus || stats.failedRefunds?.length > 0) && <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
        <h2 className="text-lg font-bold">Refunds needing attention</h2>
        {focus && !stats.failedRefunds?.some(row=>row._id===focus) && <p>This order is no longer listed as a failed refund.</p>}
        {stats.failedRefunds?.map(row=><p key={row._id} className={row._id===focus ? "font-bold" : ""}>Order {row._id} · {money(row.totalPrice)}</p>)}
      </section>}
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-700 pb-6">
        <div>
          <h2 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight flex items-center">
            <FaChartBar className="mr-4 text-orange-600" /> Platform statistics
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2 italic">
            Gross payments include Stripe tests and earlier orders. See Finance for cash commissions.
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
            Last Updated:
          </span>
          <p className="text-sm font-mono dark:text-white">
            {new Date(dataUpdatedAt).toLocaleTimeString()}
          </p>
          <button className="min-h-11 font-semibold underline" disabled={isFetching} onClick={()=>refetch()}>{isFetching ? "Refreshing..." : "Refresh"}</button>
          {isError && <p role="alert">Refresh failed. Showing earlier totals.</p>}
        </div>
      </div>

      {/* ---  Stat Cards --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-6">
        <StatCard
          title="Gross payments"
          value={stats?.revenue}
          Icon={FaMoneyBillWave}
          color="from-emerald-500 to-teal-600"
          isCurrency
        />
        <StatCard
          title="Total users"
          value={stats?.users}
          Icon={FaUser}
          color="from-blue-500 to-indigo-600"
        />
        <StatCard
          title="Orders Delivered"
          value={stats?.delivered}
          Icon={FaCheckCircle}
          color="from-orange-500 to-amber-600"
        />
        <StatCard
          title="Open orders"
          value={stats?.pending}
          Icon={FaTruckLoading}
          color="from-rose-500 to-pink-600"
        />
      </div>

      {/* ---  Charts Section --- */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue Bar Chart */}
        <ChartContainer
          title="Monthly gross payments"
          Icon={FaChartBar}
          className="xl:col-span-2"
        >
          {stats?.monthlyRevenue?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyRevenue}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E7EB"
                />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip
                  cursor={{ fill: "#f3f4f6" }}
                  content={<CustomTooltip isCurrency />}
                />
                <Bar
                  dataKey="revenue"
                  fill="#F97316"
                  radius={[6, 6, 0, 0]}
                  barSize={40}
                />

              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              No payments recorded
            </div>
          )}
        </ChartContainer>

        {/* Status Pie Chart */}
        <ChartContainer title="Order Distribution" Icon={FaChartPie}>
          {stats?.orderStatusData?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.orderStatusData.map(row => ({ ...row, name: row.name?.replaceAll("_"," ") || "Unknown" }))}
                  innerRadius="45%"
                  outerRadius="78%"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.orderStatusData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={86} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              No Status Data
            </div>
          )}
        </ChartContainer>
      </div>
    </Motion.div>
  );
};

// --- SUB-COMPONENTS ---

const StatCard = ({ title, value, Icon, color, isCurrency }) => (
  <Motion.div
    whileHover={{ y: -5 }}
    className="relative overflow-hidden bg-white dark:bg-gray-800 min-w-0 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700"
  >
    <div
      className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full opacity-10 bg-gradient-to-br ${color}`}
    />
    <div className="flex flex-wrap items-center gap-3">
      <div
        className={`p-3 rounded-xl bg-gradient-to-br ${color} text-white shadow-lg`}
      >
        {createElement(Icon, { size: 24 })}
      </div>
      <div>
        <p className="text-sm font-bold text-gray-400 uppercase tracking-tight">
          {title}
        </p>
        <h3 className="text-2xl font-black text-gray-900 dark:text-white">
          {isCurrency
            ? money(value)
            : value?.toLocaleString() ?? 0}
        </h3>
      </div>
    </div>
  </Motion.div>
);

const ChartContainer = ({ title, Icon, children, className = "" }) => (
  <div
    className={`bg-white dark:bg-gray-800 min-w-0 p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 h-[450px] flex flex-col ${className}`}
  >
    <div className="flex items-center gap-2 mb-8 shrink-0">
      <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
        {createElement(Icon, { className: "text-orange-600", size: 18 })}
      </div>
      <h3 className="text-lg font-black text-gray-800 dark:text-white tracking-tight">
        {title}
      </h3>
    </div>

    <div className="flex-1 min-h-0 w-full">{children}</div>
  </div>
);

const CustomTooltip = ({ active, payload, label, isCurrency }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 text-white p-3 rounded-lg shadow-xl border border-gray-800">
        <p className="text-xs font-bold uppercase mb-1 opacity-60">
          {label || payload[0].name || "Stats"}
        </p>
        <p className="text-lg font-black">
          {isCurrency
            ? `$${payload[0].value.toLocaleString()}`
            : payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

export default PlatformStatistics;
