import { CtaButton } from "./primitives";

function Panel({ id, label, title, children }) {
  return (
    <section id={id} aria-labelledby={id + "-title"} className="scroll-mt-24 border-y border-[var(--line)] bg-[var(--deep)] px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-4xl space-y-6 text-[17px] leading-relaxed text-[var(--text-dim)] [&_a]:underline [&_strong]:text-[var(--text)] [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-[var(--text)]">
        <p className="text-sm font-bold uppercase tracking-widest text-[var(--acid)]">{label}</p>
        <h2 id={id + "-title"} className="hv2-display text-[clamp(2rem,4vw,3rem)] text-[var(--text)]">{title}</h2>
        {children}
        <div><CtaButton>Start with the free audit</CtaButton></div>
      </div>
    </section>
  );
}

export function HearIt() {
  return (
    <Panel id="hear-it-yourself" label="Roofing voice demo" title="Hear it yourself">
      <p>Hear how a roofing voice assistant asks about the job and arranges a callback. Your team answers first. One forwarded line covers overflow and after-hours calls using your company name, service area and approved questions.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="hv2-glass rounded-2xl p-6"><h3>Recorded demo</h3><p>Audio player coming soon</p></div>
        <div className="hv2-glass rounded-2xl p-6"><h3>Demo transcript</h3><p>Written transcript coming soon</p></div>
      </div>
      <p>Free 14-day pilot for up to 40 recovered calls after setup and a successful live test. Card authorization reserves the pilot with $0 due. Billing begins at the authorized rate unless you cancel before 14 full days from activation.</p>
    </Panel>
  );
}

export function SampleReport() {
  return (
    <Panel id="sample-pilot-report" label="What you get at the end of the pilot" title="SAMPLE pilot report — here’s what it looks like">
      <p>Every 14-day pilot ends with a report built from your actual recovered calls: how many calls your team would have missed, how many were qualified leads, and how many callbacks or bookings were set. No estimates dressed up as revenue. Below is a sample so you can see the format before you start.</p>
      <div className="hv2-glass rounded-2xl p-4 sm:p-8">
        <table className="w-full text-left text-base">
          <caption className="mb-4 text-left font-bold text-[var(--acid)]">SAMPLE PILOT REPORT — EXAMPLE ONLY</caption>
          <thead><tr><th scope="col">14-day pilot (sample)</th><th scope="col" className="text-right">Example</th></tr></thead>
          <tbody>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Recovered calls answered (overflow/after-hours)</th><td className="text-right font-bold text-[var(--text)]">23</td></tr>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Qualified leads (real roofing jobs, in service area)</th><td className="text-right font-bold text-[var(--text)]">14</td></tr>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Callbacks / estimate bookings set</th><td className="text-right font-bold text-[var(--text)]">11</td></tr>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Wrong numbers / solicitors</th><td className="text-right font-bold text-[var(--text)]">4</td></tr>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Existing customers / other messages</th><td className="text-right font-bold text-[var(--text)]">5</td></tr>
            <tr className="border-t border-[var(--line)]"><th scope="row" className="py-3 pr-4 font-normal">Busiest window</th><td className="text-right font-bold text-[var(--text)]">Weekday lunch + after 6 PM</td></tr>
          </tbody>
        </table>
        <p className="mt-4 text-sm"><strong>SAMPLE — EXAMPLE ONLY.</strong> These fictional numbers show the format. They are not customer results or a promise of results. Your report uses your own pilot calls.</p>
      </div>
      <h3>What each line means</h3>
      <ul className="list-disc space-y-3 pl-6">
        <li><strong>Recovered calls</strong> — calls that rang past your team or came in after hours and would otherwise have hit voicemail.</li>
        <li><strong>Qualified leads</strong> — callers with a real roofing need inside your service area, based on the questions you approved.</li>
        <li><strong>Callbacks/bookings set</strong> — callers who left with a next step scheduled, plus a confirmation email to you after every call.</li>
        <li>Wrong numbers, solicitors and existing customers are counted separately from new leads. The busiest window shows when calls peaked.</li>
      </ul>
      <p>The report is yours either way. To avoid the first charge, cancel before 14 full days from activation. Otherwise monthly billing begins at the rate you authorized.</p>
    </Panel>
  );
}

export function DirectComparison() {
  return (
    <Panel id="compare-direct" label="The honest comparison" title="Can’t I just buy this from Smith.ai or Upfirst myself?">
      <p>Yes, you can — and we'd rather you hear that from us. Roof AI Lead Recovery is built on Smith.ai's voice platform, configured specifically for roofing companies. So the real question isn't whether the technology works. It's whether you want to set it up, tune it, and measure it yourself, or have it done for you.</p>
      <h3>The math first</h3>
      <p>At full use of the 75 included recovered calls, the $199/month founding rate works out to about $2.65 per recovered call before tax. The standard rate is $299/month. With fewer calls, the cost per call rises.</p>
      <p>A <a href="https://dmly.io/ai-receptionist-cost/">comparison of human answering plans</a> found examples at $7–$11.50 per call. Check how each plan counts calls and charges for overages.</p>
      <p><a href="https://smith.ai/pricing/ai-receptionist">Smith.ai direct</a> and <a href="https://upfirst.ai/pricing">Upfirst</a> can cost less per call. Ask what setup and ongoing changes each plan includes, then compare the same call volume.</p>
      <h3>What the difference buys you</h3>
      <ol className="list-decimal space-y-4 pl-6">
      <li><strong>Roofing-specific setup, done for you.</strong> We set up your service area, job types, qualifying questions and callback rules. You decide what to ask about storm damage, repairs, replacement, insurance and timing.</li>
      <li><strong>Staff-first overflow.</strong> Your team answers first. One forwarded line covers calls they miss during the lunch rush, storms, after hours and weekends.</li>
      <li><strong>A free missed-call audit before you pay anything.</strong> We look at where calls are likely slipping through first, so the pilot is aimed at your actual leak, not a guess.</li>
      <li><strong>A 14-day pilot on your real calls, then a report.</strong> A card authorization reserves up to 40 recovered calls with $0 due at reservation. The free pilot starts after setup and a successful live test. Monthly billing begins at the authorized rate unless you cancel before 14 full days from activation. Your end-of-pilot report shows qualified leads, callbacks and bookings from your own calls.</li>
      <li><strong>No setup fee, no contract, cancel anytime.</strong> The first 10 eligible companies lock in $199/month for 12 months, then pay $299/month standard, plus applicable tax. Optional packs add 20 calls for $50 or 50 for $100 for the current billing period only. They are never auto-purchased.</li>
      <li><strong>A person who knows your account.</strong> When storm season hits and you want the questions or hours changed, you email us — you don't log into a dashboard and re-train an agent yourself.</li>
      </ol>
      <h3>When buying direct is the right call</h3>
      <p>If someone on your team can configure and tune the service, you work across several industries, or your priority is the lowest per-call price, buy direct if the plan meets your needs and saves you money.</p>
      <h3>When Roof AI is the right call</h3>
      <p>If you run a roofing company, your team misses calls when it matters most, and you want it handled — set up for roofing, measured on real calls, and cancellable anytime — that's exactly what this is.</p>
      <p><a href="/roof-ai-vs-smith-ai-and-upfirst/">Open the standalone comparison</a> · <a href="#hear-it-yourself">Recorded demo coming soon</a></p>
    </Panel>
  );
}
