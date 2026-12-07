export const SITE_URL = "https://www.roofaileadrecovery.com";
export const HOME_TITLE = "Missed Call Recovery for Roofers | Roof AI Lead Recovery";
export const HOME_UPDATED = "2026-12-07";
export const HOME_DESCRIPTION =
  "Missed-call recovery for roofing companies: overflow and after-hours calls answered, qualified, and handed off with a clear next step. Free audit, free 14-day trial up to 40 recovered calls, $199/mo founding (first 10, locked 12 months) / $299 standard. No setup fee, no contract.";

export const SEARCH_GUIDES = [
  {
    title: "Missed-call text-back for roofers",
    href: "/resources/roofing-missed-call-text-back/",
    description: "See the first message, qualification steps and handoff rules a useful text-back workflow needs.",
  },
  {
    title: "AI receptionist for roofing companies",
    href: "/ai-receptionist-for-roofing-companies/",
    description: "Compare overflow coverage, full-time answering, setup questions and appointment workflows.",
  },
  {
    title: "After-hours answering for roofers",
    href: "/after-hours-answering-for-roofing-companies/",
    description: "Plan how evening, weekend and storm-related callers reach an approved next step.",
  },
  {
    title: "Roofing answering service vs. AI recovery",
    href: "/roofing-answering-service-vs-ai-lead-recovery/",
    description: "Compare coverage, qualification, handoff and total cost against your current process.",
  },
];

export function homeStructuredData(faqs) {
  const offerDescription = "Free missed-call audit; free 14-day trial (up to 40 recovered calls). A card authorization reserves the pilot and nothing is due at reservation; unless you cancel before the 14 full days elapse, monthly billing begins at the rate you authorized. The 14 days begin after setup and a successful live test. A trial-end report is built from the trial's real recovered calls. $199/month founding rate for the first 10 customers, locked for 12 months; $299/month standard thereafter. Paid plan includes 75 recovered calls per billing month; optional packs 20 calls/$50, 50 calls/$100, current period only, never auto-purchased. No setup fee, no contract, cancel anytime.";
  const monthlyOffer = (price, name) => ({
    "@type": "Offer",
    name,
    price,
    priceCurrency: "USD",
    url: `${SITE_URL}/signup`,
    description: `Free 14-day pilot, up to 40 recovered calls. ${offerDescription}`,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price,
      priceCurrency: "USD",
      unitText: "month",
      billingDuration: "P1M",
    },
  });
  const foundingOffer = monthlyOffer("199", "Founding rate — first 10 customers, locked for 12 months");
  const standardOffer = monthlyOffer("299", "Standard monthly rate");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Roof AI Lead Recovery",
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/media/roof_ai_lead_recovery_logo_transparent.png`,
        description: "Missed-call and after-hours recovery for roofing companies.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Roof AI Lead Recovery",
        url: `${SITE_URL}/`,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en-US",
        dateModified: HOME_UPDATED,
      },
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: `${SITE_URL}/`,
        name: HOME_TITLE,
        description: HOME_DESCRIPTION,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#service` },
        dateModified: HOME_UPDATED,
      },
      {
        "@type": "Service",
        "@id": `${SITE_URL}/#service`,
        name: "Roof AI Lead Recovery",
        serviceType: "Voice AI overflow and after-hours call recovery for roofing companies",
        url: `${SITE_URL}/`,
        provider: { "@id": `${SITE_URL}/#organization` },
        mainEntityOfPage: { "@id": `${SITE_URL}/#webpage` },
        description: "Roof AI Lead Recovery is a voice AI service through Smith.ai for roofing companies. Your team answers first; you forward one line for overflow and after-hours calls the team cannot get to. The bot is tailored to your company, qualifies the caller with your approved questions, and after each call sends a confirmation email and/or puts the appointment on your calendar. Text-back is available only if you want it.",
        offers: [foundingOffer, standardOffer],
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: "Roof AI Lead Recovery",
        url: `${SITE_URL}/`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": `${SITE_URL}/#organization` },
        description: HOME_DESCRIPTION,
        dateModified: HOME_UPDATED,
        featureList: [
          "Configured missed-call and after-hours workflows",
          "Roofing-specific qualification",
          "Approved callback or booking requests",
          "Lead tracking dashboard",
          "Keep your existing business number",
        ],
        offers: foundingOffer,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        dateModified: HOME_UPDATED,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: faqs.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };
}
