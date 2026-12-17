import { Link } from "react-router";

export default function CTASection() {
  return (
    <section className="bg-gray-950 px-5 py-16 text-center text-white">
      <h2 className="text-3xl sm:text-4xl">What's cooking nearby?</h2>
      <p className="mt-4 text-gray-300">Find a dish by chef, category or price.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3 font-semibold">
        <Link to="/meals" className="rounded-xl bg-orange-700 px-6 py-3 hover:bg-orange-800">Explore meals</Link>
        <Link to="/help" className="rounded-xl border border-gray-500 px-6 py-3 hover:bg-gray-800">Get help</Link>
      </div>
    </section>
  );
}
