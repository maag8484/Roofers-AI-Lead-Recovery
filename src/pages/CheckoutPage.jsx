import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { cardSetup } from '@/lib/cardSetup';
import { hasPilotRequest } from '@/lib/pilot';
import { isSubscriptionActive, pickActiveSubscription } from '@/lib/subscription';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { FoundingDisclosure } from '@/components/onboarding/FoundingDisclosure';
import { CardAuthorizedContinue } from '@/components/onboarding/CardAuthorizedContinue';

export default function CheckoutPage() {
  const {user}=useAuth(); const navigate=useNavigate();
  const [state,setState]=useState('checking'); const [quote,setQuote]=useState(null);
  const [error,setError]=useState(''); const [accepted,setAccepted]=useState(false); const [busy,setBusy]=useState(false);
  useEffect(()=>{let active=true;
    (async()=>{
      if(!user)return;
      const f=user.app_metadata?.roof_founding_offer;
      const eligible=!!user.email_confirmed_at && f?.status==='reserved' && f.user_id===user.id;
      if(eligible){
        const data=await cardSetup({action:'status'}); if(!active)return;
        if(data?.verified){await supabase.auth.refreshSession();if(active)setState('verified');return;}
        if(!data?.quote)throw Error('Your rate could not be verified. Please retry.');
        setQuote(data.quote);setState('ready');return;
      }
      const {data,error}=await supabase.from('subscriptions').select('status,created_at').eq('user_id',user.id).order('created_at',{ascending:false});
      if(error)throw Error('Unable to check your account. Please retry.');
      if(isSubscriptionActive(pickActiveSubscription(data)) || hasPilotRequest(user)){navigate('/onboarding',{replace:true});return;}
      const preview=await cardSetup({action:'availability'});if(active){setQuote(preview?.quote||null);setState('pending');}
    })().catch(e=>{if(active){setError(e.message);setState('error');}});
    return()=>{active=false;};
  },[user?.id,navigate]);
  async function start(event){
    event.preventDefault();if(!accepted || busy || !quote)return;
    setBusy(true);setError('');
    try{
      const data=await cardSetup({action:'start',accepted:true,terms:quote.terms,request_id:crypto.randomUUID()});
      if(data?.error==='quote_changed'){
        setQuote(data.quote);setAccepted(false);setError('Founding availability changed. Review the rate below and accept it before continuing.');setBusy(false);return;
      }
      if(!/^https:\/\/checkout\.stripe\.com\//.test(data?.url||''))throw Error('Secure authorization is unavailable. Please retry.');
      window.location.assign(data.url);
    }catch(e){setError(e.message);setBusy(false);}
  }
  return <main className="mx-auto max-w-2xl space-y-6 px-5 py-12"><Logo />
    {state==='checking' ? <p role="status">Checking your account and rate…</p> :
     state==='verified' ? <CardAuthorizedContinue /> :
     state==='error' ? <><h1 className="text-2xl font-bold">We could not verify your checkout</h1><p role="alert">{error}</p><Button onClick={()=>window.location.reload()}>Retry account check</Button></> :
     state==='pending' ? <><h1 className="text-3xl font-bold">Pilot application received</h1><p>Your email is confirmed. Eligibility must be confirmed before card authorization. Your pilot has not started.</p><FoundingDisclosure quote={quote} /><a className="underline" href="/#inquiry">Request a callback about setup</a></> :
     <><h1 className="text-3xl font-bold">{quote?.plan==='standard' ? 'Reserve Your Standard Pilot' : 'Reserve Your Founding Pilot'}</h1>
     <FoundingDisclosure quote={quote} />
     <form onSubmit={start} className="space-y-4">
       <label className="flex items-start gap-2 text-sm"><input type="checkbox" required checked={accepted} onChange={e=>setAccepted(e.target.checked)} />{quote?.consentText}</label>
       {error && <p role="alert" className="text-red-600">{error}</p>}
       <Button type="submit" disabled={!accepted || busy}>{busy?'Opening secure authorization…':'Authorize Card — $0 Due Today'}</Button>
     </form></>}
  </main>;
}
