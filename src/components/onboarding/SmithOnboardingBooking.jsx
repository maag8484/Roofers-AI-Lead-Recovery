import { SMITH_ONBOARDING_URL } from "@/config/onboarding";

export function SmithOnboardingBooking() {
  return <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-slate-800" aria-label="Smith.ai onboarding booking">
    <h2 className="text-lg font-bold">Book your Smith.ai onboarding call</h2>
    <p>Complete your business details so the setup team can prepare your call handling. Book the call as “Roof AI Lead Recovery — Onboarding”.</p>
    <a href={SMITH_ONBOARDING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700">Book Smith.ai onboarding</a>
    <p>Your pilot starts only after setup and a separate successful live test. Booking this call does not start billing.</p>
  </section>;
}
