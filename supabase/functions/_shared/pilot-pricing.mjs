export const FOUNDING_TERMS = 'pilot-14d-40calls-199-card-v4';
export const STANDARD_TERMS = 'pilot-14d-40calls-299-card-v1';
export const MONTHLY_PRICE = 'price_1TxyreCB5wADtZS1PSFxHja4';
export const FOUNDING_PROMO = 'promo_1UXlNRCB5wADtZS1pixAo3hy';
export const supportedTerms = v => v === FOUNDING_TERMS || v === STANDARD_TERMS;
export function offerFor(plan) {
  if (!['founding','standard'].includes(plan)) throw Error('Invalid offer');
  const founding = plan === 'founding';
  const monthlyCents = founding ? 19900 : 29900;
  const terms = founding ? FOUNDING_TERMS : STANDARD_TERMS;
  const rate = founding ? '$199/month for the first 12 paid months, then $299/month' : '$299/month';
  const consentText = `Save my card for Roof AI. Nothing is due today. After setup and a successful live test, my pilot runs 14 days with up to 40 recovered calls. Unless I cancel before those 14 days end, I authorize ${rate}, plus applicable tax. The paid plan includes 75 recovered calls per billing month. Extra call packs are optional and require a separate purchase.`;
  return {plan, monthlyCents, terms, rate, consentText};
}
export function authorizedOffer(session) {
  const m = session?.metadata;
  const plan = m?.terms === FOUNDING_TERMS ? 'founding' : m?.terms === STANDARD_TERMS ? 'standard' : null;
  if (!plan) throw Error('Unknown authorized terms');
  const offer = offerFor(plan);
  const si = session.setup_intent?.metadata;
  if (!/^[a-f0-9-]{36}$/i.test(m.consent_request ?? '') || m.consent_text !== offer.consentText ||
      si?.consent_request !== m.consent_request || si?.consent_text !== offer.consentText || si?.terms !== offer.terms)
    throw Error('Consent not verified');
  return offer;
}
export function validBasePrice(p, live) {
  return p?.active === true && p.livemode === live && p.currency === 'usd' && p.unit_amount === 29900 &&
    p.recurring?.interval === 'month' && p.recurring.interval_count === 1;
}
// Explicitly resolve the coupon: Stripe API versions differ in whether it is
// promo.coupon or promo.promotion.coupon and whether it is expanded.
export async function catalog(stripe, live, env) {
  const priceId = live ? MONTHLY_PRICE : env('ROOF_TEST_MONTHLY_PRICE');
  const promoId = live ? FOUNDING_PROMO : env('ROOF_TEST_FOUNDING_PROMO');
  if (!priceId || !promoId) throw Error('Offer not configured');
  const [price,promo] = await Promise.all([stripe.prices.retrieve(priceId),stripe.promotionCodes.retrieve(promoId)]);
  if (!validBasePrice(price,live)) throw Error('Monthly price changed');
  let coupon = promo.promotion?.coupon ?? promo.coupon;
  if (typeof coupon === 'string') coupon = await stripe.coupons.retrieve(coupon);
  if (!coupon || coupon.livemode !== live || coupon.currency !== 'usd' || coupon.amount_off !== 10000 ||
      coupon.duration !== 'repeating' || coupon.duration_in_months !== 12 || coupon.max_redemptions !== 10 ||
      !Number.isSafeInteger(coupon.times_redeemed) || coupon.times_redeemed < 0) throw Error('Founding coupon changed');
  const product = typeof price.product === 'string' ? price.product : price.product?.id;
  if (coupon.applies_to?.products && !coupon.applies_to.products.includes(product)) throw Error('Coupon product changed');
  const available = promo.active === true && promo.livemode === live && !promo.customer &&
    promo.restrictions?.first_time_transaction === true && !promo.restrictions.minimum_amount &&
    (!promo.expires_at || promo.expires_at*1000 > Date.now()) &&
    (!coupon.redeem_by || coupon.redeem_by*1000 > Date.now()) && coupon.valid === true && coupon.times_redeemed < 10;
  return {priceId,promoId,coupon,available,redeemed:coupon.times_redeemed};
}
export function quoteFromRow(row) {
  const offer = offerFor(row?.plan);
  if (row.monthly_cents !== offer.monthlyCents || row.terms_version !== offer.terms) throw Error('Stored quote mismatch');
  return offer;
}
