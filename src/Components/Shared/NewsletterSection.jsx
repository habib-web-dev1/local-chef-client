import { Link, useLocation } from "react-router";
import useEmail from "../../Hooks/useEmail";

export default function NewsletterSection({ confirm = false }) {
  const { hash } = useLocation();
  const { busy, sent, error, send } = useEmail();
  function submit(event) {
    event.preventDefault();
    if (confirm) send("confirm", { token: hash.slice(1) });
    else send("subscribe", { email: event.currentTarget.elements.email.value });
  }

  return (
    <section id="newsletter" className="scroll-mt-24 bg-orange-50 px-5 py-16 dark:bg-gray-900 dark:text-white">
      <div className="mx-auto max-w-xl text-center">
        <h2 className="text-3xl sm:text-4xl">{confirm ? "Confirm your subscription" : "Fresh from local kitchens"}</h2>
        {sent ? (
          <p role="status" className="mt-6 font-semibold text-green-800 dark:text-green-300">
            {confirm ? "Subscription confirmed. Welcome to LocalChef!" : "Check your inbox for a confirmation link. It expires in 24 hours."}
          </p>
        ) : (
          <>
            <p className="my-5">{confirm ? "Confirm below to receive LocalChef meal updates by email." : "Sign up for new dishes and chef highlights. Unsubscribe anytime."}</p>
            <form onSubmit={submit} className="flex flex-col justify-center gap-3 sm:flex-row">
              {!confirm && <input required type="email" name="email" maxLength={254} autoComplete="email"
                aria-label="Newsletter email" placeholder="Email address" disabled={busy}
                className="min-w-0 flex-1 rounded-xl border border-gray-400 bg-white p-4 dark:bg-gray-800" />}
              <button disabled={busy} className="rounded-xl bg-orange-700 px-6 py-4 font-bold text-white hover:bg-orange-800 disabled:opacity-60">
                {busy ? "Please wait..." : confirm ? "Confirm subscription" : "Subscribe"}
              </button>
            </form>
            {error && <p role="alert" className="mt-4 text-red-700 dark:text-red-300">{error}</p>}
          </>
        )}
        {confirm && <Link to="/" className="mt-6 inline-block underline">Back home</Link>}
      </div>
    </section>
  );
}
