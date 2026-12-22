import { supabase } from '@/lib/supabase';

export async function cardSetup(body) {
  const {data,error} = await supabase.functions.invoke('founding-card-setup',{body});
  if (error) {
    let details;
    try { details = await error.context?.json?.(); } catch { /* Non-JSON transport error. */ }
    if (details?.error === 'quote_changed' && details.quote) return details;
    throw Error(details?.error || 'Unable to check your authorization. Please retry without entering your card again.');
  }
  return data;
}
