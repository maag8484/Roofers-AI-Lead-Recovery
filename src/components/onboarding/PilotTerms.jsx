import { pilotOffer } from "@/lib/pilot";

export function PilotTerms({ user }) {
  const offer = pilotOffer(user);
  return <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-slate-700">
    <h2 className="font-bold text-slate-900">{offer.title} terms</h2>
    <ul className="mt-2 list-disc space-y-1 pl-5">
      <li>Up to 40 recovered calls over {offer.duration}, starting after setup and a successful live test call.</li>
      <li>For an operating roofing company with a forwardable business phone line. One pilot per company.</li>
      <li>Missed and after-hours overflow only. Your staff answers first; this is not a full-time receptionist replacement.</li>
      <li>A card authorization reserves the pilot; nothing is due at reservation. Unless you cancel before 14 full days from activation, monthly billing begins at the rate you authorized.</li>
      <li>At the call cap we contact you, show the count and agree on the next step. Reaching the call cap does not shorten the 14-full-day cancellation window or authorize an earlier charge.</li>
      <li>{offer.ratePlan === 'standard' ? 'Your authorized rate is $299/month.' : <>The founding rate is {offer.foundingRateLabel} locked for 12 months for the first 10 founding customers; otherwise $299/month.</>} Your eligibility and authorized rate are confirmed before your pilot starts. No setup fee, no contract, cancel anytime. Earlier accepted agreements keep their terms.</li>
    </ul>
  </div>;
}
export function SetupFraming() {
  return <div className="space-y-3 text-sm text-slate-700">
    <h2 className="text-xl font-bold text-slate-900">Your setup is free — and we do it with you.</h2>
    <p>Booking your onboarding call isn't homework. First, share your setup details: service area, urgency rules, exclusions, and where each qualified caller goes next. A specialist helps prepare your roofing workflow during onboarding. We then arrange a separate launch call to set up forwarding and run a live test so you hear exactly what your customers will hear. Your pilot starts only after setup and a successful live test.</p>
    <p>For onboarding, have your service area and routing preferences ready. For the launch call, keep your business phone nearby so we can set up forwarding and test the full flow.</p>
  </div>;
}
