const MODELS = [
  [
    "Voice recovery (this service)",
    "The call is answered in voice, qualified with your approved questions, and given a clear next step",
    "A qualified record with an owner, a callback or estimate request, and a confirmation email and/or calendar booking",
    "Answers most calls already but needs overflow + after-hours coverage without a new hire",
  ],
  [
    "Text-back only",
    "A text arrives after the missed call asking what they need",
    "A text conversation to work, once someone replies",
    "Wants the cheapest first step and has someone watching the inbox all day",
  ],
  [
    "Live answering service",
    "A person answers during covered hours and takes a message or books by script",
    "A message slip or a booked slot, depending on the service",
    "Wants every call to reach a person, including billing, supplier, and existing-project calls",
  ],
];

export function CoverageModels() {
  return (
    <section id="coverage-models" aria-labelledby="coverage-models-title" className="border-y border-[var(--line)] bg-[var(--deep)] py-16 sm:py-20">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <h2 id="coverage-models-title" className="hv2-display max-w-3xl text-3xl text-[var(--text)] sm:text-4xl">
          Compare three call coverage models
        </h2>
        <div role="region" aria-labelledby="coverage-models-title" tabIndex={0} className="mt-8 overflow-x-auto rounded-2xl border border-[var(--line-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acid)]">
          <table className="w-full min-w-[760px] text-left text-sm leading-6 text-[var(--text-dim)]">
            <caption className="sr-only">Voice recovery, text-back only, and live answering service comparison</caption>
            <thead className="bg-[var(--glass)] text-[var(--text)]">
              <tr>
                {["Model", "Caller experience", "What the office gets", "Fits a roofer that…"].map((heading) => (
                  <th key={heading} scope="col" className="px-5 py-4 font-bold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODELS.map(([model, ...cells]) => (
                <tr key={model} className="border-t border-[var(--line)] align-top">
                  <th scope="row" className="w-1/5 px-5 py-5 font-bold text-[var(--text)]">{model}</th>
                  {cells.map((cell) => <td key={cell} className="px-5 py-5">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-sm leading-7 text-[var(--text-dim)]">
          The <a className="underline underline-offset-4" href="/roofing-answering-service-vs-ai-lead-recovery/">answering-service comparison page</a> lays out the same choice in more detail, including when a live service is the better fit.
        </p>
      </div>
    </section>
  );
}
