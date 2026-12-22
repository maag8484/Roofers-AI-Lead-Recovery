export function FoundingDisclosure({quote}) {
  return <section className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-slate-800">
    <h2 className="font-bold">{quote?.plan==='standard' ? 'Standard pilot terms — $299/month' : quote?.plan==='founding' ? 'Founding pilot terms — $199/month' : 'Free pilot and monthly pricing'}</h2>
    <p>A card authorization reserves an eligible pilot. Nothing is due at reservation. Your free 14-day pilot starts only after setup and a successful live test and covers up to 40 recovered calls.</p>
    <p>Unless you cancel before 14 full days elapse from activation, monthly billing begins at the rate you authorize, plus applicable tax.</p>
    <p>{quote ? <>Your quoted rate: <strong>{quote.rate}</strong>. Eligibility and availability are confirmed before you authorize your card.</> : <>The first 10 eligible founding customers receive $199/month locked for 12 months; the standard rate is $299/month. Your rate is confirmed before card authorization.</>}</p>
    <p>The paid plan includes 75 recovered calls per billing month. Optional packs add 20 calls for $50 or 50 calls for $100 for that period only. No pack is purchased automatically.</p>
    <p>No setup fee, no contract, cancel anytime. Previously accepted offers keep their agreed terms. Creating or confirming an account does not authorize a charge.</p>
  </section>;
}
