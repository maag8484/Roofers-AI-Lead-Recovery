export const REFERRAL_TTL_MS = 90 * 86400000;
export const REFERRAL_KEY = 'roof_ai_partner_ref';
export const validReferralCode = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
// A plain visit never renews the window. Only an explicit valid ref replaces it.
export function referralCode(location = globalThis.location, storage, document = globalThis.document, now = Date.now()) {
  const candidate = new URLSearchParams(location?.search || '').get('ref');
  try { storage ??= globalThis.localStorage; } catch { /* Cookie fallback. */ }
  const parse = value => {
    try {
      const item = JSON.parse(value);
      return validReferralCode(item?.code) && Number.isSafeInteger(item.trackedAt) && item.trackedAt <= now &&
        item.expiresAt === item.trackedAt + REFERRAL_TTL_MS && item.expiresAt > now ? item : null;
    } catch { return null; }
  };
  let local, cookie;
  try { local = parse(storage?.getItem(REFERRAL_KEY)); } catch { /* Storage disabled. */ }
  try { cookie = parse(decodeURIComponent(document?.cookie?.split('; ').find(v => v.startsWith(REFERRAL_KEY+'='))?.slice(REFERRAL_KEY.length+1)||'')); } catch { /* Cookies disabled. */ }
  const saved = [local,cookie].filter(Boolean).sort((a,b)=>b.trackedAt-a.trackedAt)[0];
  const item = validReferralCode(candidate) ? {code:candidate,trackedAt:now,expiresAt:now+REFERRAL_TTL_MS} : saved;
  if (item) {
    const value=JSON.stringify(item);
    try { storage?.setItem(REFERRAL_KEY,value); } catch { /* Cookie still works. */ }
    try { if(document) document.cookie=REFERRAL_KEY+'='+encodeURIComponent(value)+'; Path=/; Max-Age='+Math.floor((item.expiresAt-now)/1000)+'; SameSite=Lax'+(location?.protocol==='https:'?'; Secure':''); } catch { /* Storage still works. */ }
    return item.code;
  }
  try { storage?.removeItem(REFERRAL_KEY); } catch { /* Optional cleanup. */ }
  try { if(document) document.cookie=REFERRAL_KEY+'=; Path=/; Max-Age=0; SameSite=Lax'; } catch { /* Optional cleanup. */ }
  return null;
}
export function signupReferralMetadata(location,storage,document,now) {
  return {signup_app:'roof_ai',partner_ref:referralCode(location,storage,document,now)};
}
if (typeof window !== 'undefined') referralCode();
