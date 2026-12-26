import { useState } from "react";
import { Link } from "react-router";
import useTitle from "../Hooks/useTitle";

const guides = [
  ["Account", "How do I create an account?", "Choose Register, add a profile photo and fill in your details. Sign in with your email and password.", "/register", "Register"],
  ["Account", "Where can I update my details?", "Open My Profile from your dashboard to review your account and edit your details.", "/dashboard/profile", "My profile"],
  ["Ordering", "How do I order a meal?", "Search by dish or filter by chef. Open the meal, check its ingredients and price, then enter the quantity and delivery address before confirming.", "/meals", "Browse meals"],
  ["Ordering", "Where are my saved meals?", "Use the heart on a meal to save it. Open Favorite Meals in your dashboard to return to it.", "/dashboard/favorite-meals", "Favorite meals"],
  ["Payment", "How do I pay?", "Open My Orders and choose the payment option on an eligible order. Complete checkout and check the payment status before trying again.", "/dashboard/my-orders", "My orders"],
  ["Delivery", "Where is my order?", "Check the status in My Orders. If the delivery address needs a correction, contact support with your order number.", "/dashboard/my-orders", "Check status"],
  ["Chefs", "How do I become a chef?", "Open My Profile and request the chef role. Once approved, use the chef dashboard to add meals and manage order requests.", "/dashboard/profile", "View profile"],
  ["Safety", "How do I report a problem?", "Describe what happened and include the order number if relevant. Keep passwords and payment details out of your message.", "/contact", "Contact support"],
];

export default function Help() {
  useTitle("Help center");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("All");
  const results = guides.filter(([group, title, body]) =>
    (topic === "All" || topic === group) &&
    [group, title, body].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <main className="bg-orange-50 dark:bg-gray-950 dark:text-white px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl text-center">How can we help?</h1>
        <input type="search" aria-label="Search help" placeholder="Search for help articles..."
          value={search} onChange={event => setSearch(event.target.value)}
          className="my-6 w-full p-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-400" />
        <div className="flex flex-wrap gap-2">
          {["All", ...new Set(guides.map(([group]) => group))].map(group => (
            <button key={group} aria-pressed={topic === group} onClick={() => setTopic(group)}
              className="px-4 py-3 rounded-full text-sm font-semibold bg-white dark:bg-gray-800 aria-pressed:bg-orange-700 dark:aria-pressed:bg-orange-700 aria-pressed:text-white">
              {group}
            </button>
          ))}
        </div>
        <p className="my-5" role="status">{results.length ? results.length === 1 ? "1 result" : results.length + " results" : "No matches. Choose All or try a different search."}</p>
        {results.map(([, title, body, path, action]) => (
          <details key={title} className="mb-3 rounded-xl bg-white dark:bg-gray-800 shadow-sm px-5">
            <summary className="cursor-pointer font-semibold py-5">{title}</summary>
            <p>{body}</p>
            <Link className="inline-block py-4 font-semibold underline text-orange-700 dark:text-orange-400" to={path}>{action}</Link>
          </details>
        ))}
        <Link to="/dashboard/support?new=1" className="mr-5 inline-block mt-5 rounded-xl bg-orange-700 px-4 py-3 font-bold text-white">Open a support ticket</Link>
        <Link to="/contact" className="inline-block mt-5 py-3 underline">Still need help? Contact support</Link>
      </div>
    </main>
  );
}
