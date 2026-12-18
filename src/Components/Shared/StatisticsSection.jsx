import { useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import axios from "axios";
import { FaUtensils, FaUsers, FaCommentDots, FaShoppingBag } from "react-icons/fa";

const metrics = [
  ["dishes", "Available meals", FaUtensils],
  ["chefs", "Active chefs", FaUsers],
  ["feedback", "Customer reviews", FaCommentDots],
  ["delivered", "Delivered orders", FaShoppingBag],
];

export default function StatisticsSection() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["marketplace-summary"],
    queryFn: async ({ signal }) => (await axios.get(
      import.meta.env.VITE_SERVER_URL + "/meals/summary", { signal }
    )).data,
  });

  return (
    <section aria-label="LocalChef in numbers" className="mx-auto max-w-6xl px-4 py-8">
      {isError ? (
        <p role="status" className="text-center">Statistics unavailable. <button onClick={() => refetch()} className="underline">Retry</button></p>
      ) : (
        <dl aria-busy={isPending} className="grid grid-cols-2 gap-6 rounded-3xl bg-gray-950 px-4 py-9 text-center text-white md:grid-cols-4">
          {metrics.map(([key, label, Icon]) => (
            <div key={key} className="flex flex-col items-center gap-2">
              <dt className="text-sm font-medium text-gray-200">{label}</dt>
              <dd className="order-first flex flex-wrap items-center justify-center gap-3 text-3xl font-bold tabular-nums">
                {createElement(Icon, { "aria-hidden": true, className: "text-xl text-orange-400" })}
                {data?.[key]?.toLocaleString() ?? "..."}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
