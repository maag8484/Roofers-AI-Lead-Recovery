export function serverPartnerRef(user) {
  const code=user?.app_metadata?.roof_partner_ref?.code;
  return typeof code==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(code) ? {partner_ref:code} : {};
}
