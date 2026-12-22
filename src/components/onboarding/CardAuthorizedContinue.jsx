import { Link } from "react-router-dom";

export function CardAuthorizedContinue() {
  return <section className="space-y-4">
    <h1 className="text-3xl font-bold">Card authorized successfully — $0 due today.</h1>
    <p>Your card is securely saved. No subscription or pilot has been started.</p>
    <p>Next, share your business details and book your Smith.ai onboarding call. Your 14-day pilot starts only after setup and a successful live test.</p>
    <Link to="/onboarding" className="inline-flex rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700">Continue onboarding</Link>
  </section>;
}
