import { report } from "../../monitor";
import { useEffect } from "react";
import { Link, useRouteError } from "react-router";

export default function ErrorPage() {
  const missing = Number(useRouteError()?.status) === 404;
  useEffect(() => { if (!missing) report("render"); }, [missing]);
  return (
    <main className="min-h-dvh grid place-content-center gap-6 p-6 text-center bg-orange-50 dark:bg-gray-950 dark:text-white">
      <meta name="robots" content="noindex" />
      <p className="font-bold text-orange-700 dark:text-orange-400">{missing ? "404" : "LocalChef"}</p>
      <h1 className="text-3xl sm:text-5xl">{missing ? "Page not found" : "This page couldn't load"}</h1>
      <p>{missing ? "Check the address or explore the latest meals." : "Please try again in a moment."}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link className="rounded-xl p-3 underline" to="/">Back home</Link>
        <Link className="rounded-xl p-3 bg-orange-700 text-white" to="/meals">Browse meals</Link>
      </div>
    </main>
  );
}
