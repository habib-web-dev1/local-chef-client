import { createElement } from "react";
import { money } from "./useOverview";
import { Link } from "react-router";
import { FaArrowRight, FaSyncAlt } from "react-icons/fa";

export default function Overview({ title, action, query, metrics, heading, links, children }) {
  return (
    <section className="max-w-6xl mx-auto space-y-6 text-gray-950 dark:text-white">
      <header className="flex flex-wrap gap-5 items-center justify-between rounded-3xl bg-gray-900 dark:bg-gray-800 text-white p-6 lg:p-9">
        <div>
          <p className="text-xs font-bold tracking-widest uppercase text-orange-300 mb-2">Overview</p>
          <h1 className="text-3xl lg:text-4xl tracking-tight break-words">{title}</h1>
        </div>
        <Link className="flex items-center gap-3 rounded-full bg-orange-700 hover:bg-orange-800 px-5 py-3 font-semibold" to={action[1]}>
          {action[0]} <FaArrowRight />
        </Link>
      </header>
      <div className="flex flex-wrap gap-x-4 gap-y-1 items-center">
        {links.map(([label, path]) => (
          <Link key={path} to={path} className="inline-flex min-h-11 items-center font-semibold text-orange-800 dark:text-orange-300 hover:underline">{label}</Link>
        ))}
        <button className="ml-auto flex min-h-11 items-center gap-2 text-sm p-2" disabled={query.isFetching} onClick={() => query.refetch()}>
          <FaSyncAlt className={query.isFetching ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      {query.isPending ? <p role="status">Loading overview...</p> : query.isError ? (
        <p role="alert">Could not load your overview. Use Refresh to try again.</p>
      ) : (
        <>
          <dl className="grid gap-4 lg:grid-cols-3">
            {metrics.map(([label, value, Icon]) => (
              <div key={label} className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
                <dt className="flex gap-3 items-center font-medium text-gray-600 dark:text-gray-300">
                  {createElement(Icon, { className: "text-orange-600" })} {label}
                </dt>
                <dd className="mt-3 text-3xl font-bold tabular-nums break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="p-5 lg:p-7 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
            <h2 className="text-xl mb-4">{heading}</h2>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">{children}</ul>
          </div>
        </>
      )}
    </section>
  );
}

export function OrderRows({ orders, chef = false }) {
  return orders.slice(0, 5).map(order => (
    <li key={order._id}>
      <Link to={chef ? "order-requests" : "my-orders"} className="flex flex-wrap items-center gap-3 py-4 hover:text-orange-600">
        {order.mealImage && <img src={order.mealImage} alt="" className="size-14 rounded-xl object-cover" />}
        <div className="flex-1 min-w-32">
          <p className="font-semibold break-words">{order.mealName}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {chef ? order.userName : new Date(order.createdAt).toLocaleDateString()} / Qty {order.quantity}
          </p>
        </div>
        <span className="capitalize text-sm rounded-full px-3 py-1 bg-orange-50 text-orange-900">{order.status?.replaceAll("_", " ")} / {order.payment?.status?.replaceAll("_", " ")}</span>
        <strong>{money(order.totalPrice)}</strong>
      </Link>
    </li>
  ));
}
