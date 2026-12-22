import {serverPartnerRef} from './partner-attribution.mjs';
import {founderContext, ownedSetup} from './founding-card-setup.mjs';
import {offerFor, authorizedOffer, catalog, quoteFromRow, supportedTerms} from './pilot-pricing.mjs';

export function createPilotCardHandler({db,stripe,live,env,getUser,handleOptions,json}) {
  const stored = async ctx => {
    const {data,error} = await db.from('roof_pilot_quotes').select('*').eq('reservation_id',ctx.reservation).maybeSingle();
    if (error) throw error;
    if (data && (data.user_id !== ctx.userId || data.customer_id !== ctx.customer)) throw Error('Quote owner mismatch');
    return data;
  };
  const availableQuote = async () => {
    const c = await catalog(stripe,live,env);
    const {data,error} = await db.rpc('roof_pilot_founder_capacity',{p_redeemed:c.available ? c.redeemed : 10});
    if (error || !Number.isSafeInteger(data)) throw Error('Availability unavailable');
    return {quote:offerFor(data > 0 ? 'founding' : 'standard'),catalog:c};
  };
  return async req => {
    const pre=handleOptions(req);if(pre)return pre;
    if(req.method!=='POST')return json({error:'Method not allowed'},405);
    const input=await req.json().catch(()=>null);if(!input)return json({error:'Invalid request'},400);
    try {
      if(input.action==='availability')return json({quote:(await availableQuote()).quote});
      if(env('ROOF_CARD_SETUP_READY')!=='true')return json({error:'Card setup unavailable'},503);
      const {user}=await getUser(req);if(!user)return json({error:'Sign in required'},401);
      let ctx;try{ctx=founderContext(user);}catch{return json({error:'No eligible reserved offer'},403);}
      const check = async session => {
        if(!ownedSetup(session,ctx,live))return false;
        const accepted = authorizedOffer(session);
        const row = await stored(ctx);
        // Legacy founding sessions predate this table and keep their agreed rate.
        if((accepted.plan==='standard' && !row) || (row && quoteFromRow(row).terms!==accepted.terms))return false;
        const pm = await stripe.paymentMethods.retrieve(session.setup_intent.payment_method);
        if(pm.customer!==ctx.customer || pm.livemode!==live)return false;
        const latest=(await db.auth.admin.getUserById(user.id)).data?.user;
        const current=latest?.app_metadata?.roof_founding_offer;
        if(current?.reservation_id!==ctx.reservation || current?.stripe_customer_id!==ctx.customer || current.status!=='reserved')return false;
        if(current.card_verified!==true || current.authorized_terms!==accepted.terms){
          const updated={...current,card_verified:true,card_verified_at:new Date().toISOString(),card_verified_session:session.id,
            auth_status:'card_verified',authorized_terms:accepted.terms,rate_plan:accepted.plan,monthly_cents:accepted.monthlyCents};
          const {error}=await db.auth.admin.updateUserById(user.id,{app_metadata:{...latest.app_metadata,roof_founding_offer:updated}});
          if(error)throw error;
        }
        return accepted;
      };
      if(input.action==='verify'){
        if(!/^cs_(live|test)_[a-zA-Z0-9]+$/.test(input.session_id??''))return json({error:'Invalid session'},400);
        const session=await stripe.checkout.sessions.retrieve(input.session_id,{expand:['setup_intent']});
        const quote=await check(session);
        return json({verified:!!quote,status:session.status,...(quote ? {quote} : {})});
      }
      if(input.action==='status'){
        const sessions=await stripe.checkout.sessions.list({customer:ctx.customer,limit:100});
        for(const item of sessions.data){
          if(item.metadata?.reservation!==ctx.reservation || item.status!=='complete' || item.mode!=='setup')continue;
          const session=await stripe.checkout.sessions.retrieve(item.id,{expand:['setup_intent']});
          const quote=await check(session);if(quote)return json({verified:true,session_id:session.id,quote});
        }
        const pinned=user.app_metadata?.roof_founding_offer?.card_verified_session;
        if(pinned){const session=await stripe.checkout.sessions.retrieve(pinned,{expand:['setup_intent']});
          const quote=await check(session);if(quote)return json({verified:true,session_id:session.id,quote});
          return json({error:'Saved authorization requires review'},409);}
        const row=await stored(ctx);
        return json({verified:false,quote:row ? quoteFromRow(row) : (await availableQuote()).quote});
      }
      if(input.action!=='start' || input.accepted!==true || !supportedTerms(input.terms) ||
         !/^[a-f0-9-]{36}$/i.test(input.request_id??''))return json({error:'Explicit acceptance required'},400);
      if(user.app_metadata.roof_founding_offer.card_verified===true)return json({error:'Card already verified'},409);
      const cust=await stripe.customers.retrieve(ctx.customer);
      if(cust.deleted || cust.livemode!==live || cust.metadata.supabase_user_id!==user.id || cust.email?.toLowerCase()!==user.email?.toLowerCase())return json({error:'Customer mismatch'},409);
      let row=await stored(ctx);
      if(!row){
        const current=await availableQuote();
        const {data,error}=await db.rpc('reserve_roof_pilot_quote',{p_user:user.id,p_customer:ctx.customer,p_reservation:ctx.reservation,
          p_redeemed:current.catalog.available ? current.catalog.redeemed : 10,p_expected_terms:input.terms});
        if(error){if(error.message?.includes('quote_changed'))return json({error:'quote_changed',quote:(await availableQuote()).quote},409);throw error;}
        row=data?.[0];if(!row)throw Error('Quote not reserved');
      }
      const quote=quoteFromRow(row);
      if(quote.terms!==input.terms)return json({error:'quote_changed',quote},409);
      const metadata={...serverPartnerRef(user),terms:quote.terms,user_id:user.id,reservation:ctx.reservation,
        consent_text:quote.consentText,consent_request:input.request_id,rate_plan:quote.plan,monthly_cents:String(quote.monthlyCents)};
      const session=await stripe.checkout.sessions.create({
        mode:'setup',currency:'usd',customer:ctx.customer,client_reference_id:user.id,metadata,
        billing_address_collection:'required',customer_update:{address:'auto'},
        setup_intent_data:{metadata},custom_text:{submit:{message:quote.consentText}},
        success_url:'https://www.roofaileadrecovery.com/checkout/success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url:'https://www.roofaileadrecovery.com/checkout'
      },{idempotencyKey:'roof-setup:'+ctx.reservation+':'+input.request_id});
      return json({url:session.url,quote});
    } catch {return json({error:'Card authorization or quote is temporarily unavailable. Please retry; do not repeat a completed card setup.'},503);}
  };
}
