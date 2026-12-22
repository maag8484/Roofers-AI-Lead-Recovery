import test from 'node:test';
import assert from 'node:assert/strict';
import {createPilotCardHandler} from '../supabase/functions/_shared/pilot-card-handler.mjs';
import {createFounderBillingHandler,createFounderActivationHandler} from '../supabase/functions/_shared/founder-worker-handlers.mjs';
import {offerFor,FOUNDING_TERMS,STANDARD_TERMS,catalog} from '../supabase/functions/_shared/pilot-pricing.mjs';
import {hasPilotRequest,pilotOffer} from '../src/lib/pilot.js';

// All records, credentials and Stripe calls here are in-memory fixtures only.
const uid='11111111-1111-4111-8111-111111111111', company='22222222-2222-4222-8222-222222222222';
const requestId='33333333-3333-4333-8333-333333333333', secret='offline-worker-secret'.repeat(3);
const now=Date.parse('2026-12-22T15:00:00Z'), hour=3600000;
const post=(body,auth=false)=>new Request('https://offline.invalid/function',{method:'POST',headers:auth?{authorization:`Bearer ${secret}`}:{},body:JSON.stringify(body)});
function fixture({plan='founding',redeemed=0,reserved=0,pinned=true,legacy=false}={}){
  const offer=offerFor(plan), calls={checkouts:[],subscriptions:[],coupons:[],updates:[]};
  const user={id:uid,email:'owner@offline.invalid',email_confirmed_at:'2026-12-01T00:00:00Z',app_metadata:{roof_founding_offer:{version:FOUNDING_TERMS,status:'reserved',user_id:uid,reservation_id:'offline_reservation',stripe_customer_id:'cus_offline'}}};
  let quote=pinned&&!legacy ? {reservation_id:'offline_reservation',user_id:uid,customer_id:'cus_offline',plan,monthly_cents:offer.monthlyCents,terms_version:offer.terms}:null;
  const metadata={reservation:'offline_reservation',user_id:uid,terms:offer.terms,consent_request:requestId,consent_text:offer.consentText};
  const session={id:'cs_test_offline',mode:'setup',status:'complete',livemode:false,customer:'cus_offline',client_reference_id:uid,created:(now-337*hour)/1000,metadata,
    setup_intent:{status:'succeeded',customer:'cus_offline',usage:'off_session',payment_method:'pm_offline',metadata:{...metadata}}};
  const activation={reservation_id:'offline_reservation',user_id:uid,company_id:company,customer_id:'cus_offline',setup_session_id:session.id,
    live_test_receipt:'offline-receipt',activated_at:new Date(now-336*hour).toISOString(),consent_version:offer.terms,canceled_at:null,claimed_at:null,stripe_subscription_id:null};
  const state={user,session,activation,quote,hasActivation:true,sessions:[],redeemed,reserved};
  const db={from(table){let operation,values;
    const q={select(){return q;},eq(){return q;},update(v){operation='update';values=v;return q;},insert(v){operation='insert';values=v;return q;},
      single(){return resolve();},maybeSingle(){return resolve();},then(a,b){return resolve().then(a,b);}};
    async function resolve(){
      if(table==='roof_pilot_quotes')return {data:state.quote,error:null};
      if(table==='roofing_companies')return {data:{id:company,user_id:uid,is_live:true,details_submitted:true},error:null};
      if(table==='roof_founder_activations'){
        if(operation==='update'){Object.assign(state.activation,values);calls.updates.push(values);return {data:{reservation_id:'offline_reservation'},error:null};}
        if(operation==='insert'){state.activation=values;state.hasActivation=true;calls.updates.push(values);return {error:null};}
        return {data:state.hasActivation?state.activation:null,error:null};
      }
      throw Error('Unexpected table '+table);
    }return q;
  },auth:{admin:{getUserById:async()=>({data:{user},error:null}),updateUserById:async(_,v)=>{user.app_metadata=v.app_metadata;return {error:null};}}},
    async rpc(name,args){
      const capacity=Math.max(0,10-state.redeemed-state.reserved);
      if(name==='roof_pilot_founder_capacity')return {data:Math.min(capacity,10-args.p_redeemed),error:null};
      if(name==='reserve_roof_pilot_quote'){
        const chosen=offerFor(capacity>0&&args.p_redeemed<10?'founding':'standard');
        if(args.p_expected_terms!==chosen.terms)return {error:{message:'quote_changed'}};
        state.quote={reservation_id:args.p_reservation,user_id:args.p_user,customer_id:args.p_customer,plan:chosen.plan,monthly_cents:chosen.monthlyCents,terms_version:chosen.terms};
        return {data:[state.quote],error:null};
      }
      if(name==='claim_due_roof_founder_trial'){state.activation.claimed_at=new Date(now).toISOString();return {data:[{...state.activation}],error:null};}
      throw Error('Unexpected RPC');
    }};
  const price={active:true,livemode:false,currency:'usd',unit_amount:29900,recurring:{interval:'month',interval_count:1},product:'prod_offline'};
  const stripe={prices:{retrieve:async()=>price},promotionCodes:{retrieve:async()=>({id:'promo_offline',active:true,livemode:false,promotion:{coupon:'coupon_offline'},restrictions:{first_time_transaction:true}})},
    coupons:{retrieve:async()=>({id:'coupon_offline',livemode:false,currency:'usd',amount_off:10000,duration:'repeating',duration_in_months:12,max_redemptions:10,times_redeemed:state.redeemed,valid:state.redeemed<10}),
      create:async(p,k)=>{calls.coupons.push({p,k});return {...p,id:'coupon_reserved',livemode:false,valid:true};}},
    checkout:{sessions:{retrieve:async()=>session,list:async()=>({data:state.sessions}),create:async(p,k)=>{calls.checkouts.push({p,k});return {id:'cs_test_new',url:'https://checkout.stripe.com/c/pay/offline'};}}},
    customers:{retrieve:async()=>({id:'cus_offline',email:user.email,livemode:false,metadata:{supabase_user_id:uid},address:{country:'US',postal_code:'00000'}})},
    paymentMethods:{retrieve:async()=>({id:'pm_offline',customer:'cus_offline',livemode:false})},
    subscriptions:{list:async()=>({data:[]}),create:async(p,k)=>{calls.subscriptions.push({p,k});return {id:'sub_offline',customer:'cus_offline',livemode:false,status:'active'};}}};
  const env=n=>({ROOF_CARD_SETUP_READY:'true',ROOF_FOUNDER_BILLING_READY:'true',ROOF_FOUNDER_ACTIVATION_READY:'true',
    ROOF_FOUNDER_WORKER_SECRET:secret,ROOF_FOUNDER_ACTIVATION_SECRET:secret,ROOF_TEST_MONTHLY_PRICE:'price_offline',ROOF_TEST_FOUNDING_PROMO:'promo_offline'})[n];
  const common={db,stripe,env,live:false,now:()=>now};
  return {state,calls,db,stripe,env,
    card:createPilotCardHandler({...common,getUser:async()=>({user:state.user}),handleOptions:()=>null,json:(b,s=200)=>Response.json(b,{status:s})}),
    bill:createFounderBillingHandler(common),activate:createFounderActivationHandler(common)};
}
const start=terms=>({action:'start',accepted:true,terms,request_id:requestId});

test('signup availability changes from founding to standard at ten redemptions, without writing records',async()=>{
  for(const [redeemed,expected] of [[9,'founding'],[10,'standard']]){
    const f=fixture({redeemed,pinned:false});
    const result=await f.card(post({action:'availability'}));
    assert.equal((await result.json()).quote.plan,expected);assert.equal(f.state.quote,null);
    assert.equal(f.calls.checkouts.length,0);assert.equal(f.calls.subscriptions.length,0);
  }
});
test('pending founding reservations also close the final slot before pilots begin billing',async()=>{
  const f=fixture({redeemed:8,reserved:2,pinned:false});
  assert.equal((await (await f.card(post({action:'status'}))).json()).quote.plan,'standard');
});
test('customer eleven authorizes the standard rate in setup mode, with no charge or subscription',async()=>{
  const f=fixture({redeemed:10,plan:'standard',pinned:false});
  const r=await f.card(post(start(STANDARD_TERMS)));assert.equal(r.status,200);
  const {p}=f.calls.checkouts[0];assert.equal(p.mode,'setup');assert.equal(p.metadata.monthly_cents,'29900');
  assert.match(p.custom_text.submit.message,/authorize \$299\/month/);assert.doesNotMatch(p.custom_text.submit.message,/\$199/);
  assert.equal(p.setup_intent_data.metadata.terms,STANDARD_TERMS);assert.equal(f.calls.subscriptions.length,0);
  assert.equal(p.line_items,undefined);assert.equal(p.payment_method_types,undefined);
});
test('last-slot race returns a usable standard quote for new explicit consent; never silently raises the rate',async()=>{
  const f=fixture({redeemed:10,pinned:false});
  const r=await f.card(post(start(FOUNDING_TERMS)));assert.equal(r.status,409);
  const b=await r.json();assert.equal(b.error,'quote_changed');assert.equal(b.quote.monthlyCents,29900);
  assert.equal(f.calls.checkouts.length,0);assert.equal(f.state.quote,null);
  assert.equal((await f.card(post(start(STANDARD_TERMS)))).status,200);
});
test('an existing founding quote is immutable even after the shared coupon is exhausted',async()=>{
  const f=fixture({redeemed:10});
  assert.equal((await f.card(post(start(FOUNDING_TERMS)))).status,200);
  assert.equal(f.calls.checkouts[0].p.metadata.monthly_cents,'19900');
});
test('standard verification stores the actual agreed rate and grants onboarding access',async()=>{
  const f=fixture({plan:'standard'});assert.equal(hasPilotRequest(f.state.user),false);
  const r=await f.card(post({action:'verify',session_id:'cs_test_offline'}));assert.equal((await r.json()).verified,true);
  assert.equal(hasPilotRequest(f.state.user),true);assert.equal(pilotOffer(f.state.user).foundingRateLabel,'$299/month');
  f.state.user.app_metadata.roof_founding_offer.status='revoked';assert.equal(hasPilotRequest(f.state.user),false);
});
test('forged consent, missing standard quote and wrong payment ownership never verify',async()=>{
  for(const mutate of [f=>{f.state.session.metadata.consent_text='forged';},f=>{f.state.quote=null;},f=>{f.state.session.setup_intent.customer='cus_other';}]){
    const f=fixture({plan:'standard'});mutate(f);
    const r=await f.card(post({action:'verify',session_id:'cs_test_offline'}));
    const body=await r.json();assert.notEqual(body.verified,true);assert.notEqual(f.state.user.app_metadata.roof_founding_offer.card_verified,true);
  }
});
test('unconfirmed, ineligible and anonymous users cannot create a setup session',async()=>{
  for(const mutate of [f=>{f.state.user.email_confirmed_at=null;},f=>{f.state.user.app_metadata.roof_founding_offer.status='revoked';},f=>{f.state.user=null;}]){
    const f=fixture();mutate(f);const r=await f.card(post(start(FOUNDING_TERMS)));
    assert.ok([401,403].includes(r.status));assert.equal(f.calls.checkouts.length,0);
  }
});
test('standard billing after 14 full days uses the $299 base price without any discount',async()=>{
  const f=fixture({plan:'standard',redeemed:10});const r=await f.bill(post({reservation_id:'offline_reservation'},true));
  assert.equal(r.status,200);assert.equal(f.calls.subscriptions.length,1);
  const {p,k}=f.calls.subscriptions[0];assert.deepEqual(p.items,[{price:'price_offline'}]);assert.equal(p.discounts,undefined);
  assert.equal(p.metadata.pilot_terms_version,STANDARD_TERMS);assert.equal(k.idempotencyKey,'roof-founder-first-paid:offline_reservation');
});
test('founding billing applies the 12-month $100 discount to the $299 base price',async()=>{
  const f=fixture();assert.equal((await f.bill(post({reservation_id:'offline_reservation'},true))).status,200);
  assert.deepEqual(f.calls.subscriptions[0].p.discounts,[{promotion_code:'promo_offline'}]);assert.equal(f.calls.coupons.length,0);
});
test('an already accepted founding agreement remains $199 if the shared coupon becomes exhausted',async()=>{
  const f=fixture({redeemed:10,legacy:true});assert.equal((await f.bill(post({reservation_id:'offline_reservation'},true))).status,200);
  const coupon=f.calls.coupons[0].p;assert.equal(coupon.amount_off,10000);assert.equal(coupon.duration_in_months,12);assert.equal(coupon.max_redemptions,1);
  assert.deepEqual(f.calls.subscriptions[0].p.discounts,[{coupon:'coupon_reserved'}]);
});
test('canceled, not-yet-due, previously claimed and overdue pilots never create a subscription',async()=>{
  for(const mutate of [f=>{f.state.activation.canceled_at=new Date(now).toISOString();},f=>{f.state.activation.activated_at=new Date(now-335*hour).toISOString();},
    f=>{f.state.activation.claimed_at=new Date(now).toISOString();},f=>{f.state.activation.activated_at=new Date(now-338*hour).toISOString();}]){
    const f=fixture({plan:'standard'});mutate(f);await f.bill(post({reservation_id:'offline_reservation'},true));assert.equal(f.calls.subscriptions.length,0);
  }
});
test('mismatched stored rate or activation consent never permits a charge',async()=>{
  for(const mutate of [f=>{f.state.quote.terms_version=FOUNDING_TERMS;},f=>{f.state.activation.consent_version=FOUNDING_TERMS;}]){
    const f=fixture({plan:'standard'});mutate(f);await f.bill(post({reservation_id:'offline_reservation'},true));assert.equal(f.calls.subscriptions.length,0);
  }
});
test('standard activation records standard consent only after verified setup and live test',async()=>{
  const f=fixture({plan:'standard'});f.state.hasActivation=false;
  const r=await f.activate(post({company_id:company,live_test_at:new Date(now).toISOString(),receipt:'offline-live-test',setup_session:'cs_test_offline'},true));
  assert.equal(r.status,200);const b=await r.json();assert.equal(b.first_charge_at,new Date(now+336*hour).toISOString());
  assert.equal(f.state.activation.consent_version,STANDARD_TERMS);assert.equal(f.calls.subscriptions.length,0);
});
test('workers require their existing secret and gates before reading or billing',async()=>{
  const f=fixture();assert.equal((await f.bill(post({reservation_id:'offline_reservation'}))).status,403);
  assert.equal((await f.activate(post({}))).status,403);assert.equal(f.calls.subscriptions.length,0);
});
test('Stripe coupon IDs are resolved on both supported API response shapes',async()=>{
  const f=fixture();f.stripe.promotionCodes.retrieve=async()=>({active:true,livemode:false,coupon:'coupon_offline',restrictions:{first_time_transaction:true}});
  assert.equal((await catalog(f.stripe,false,f.env)).available,true);
});

test('protected signup partner ref persists on card setup and paid subscription metadata',async()=>{
 const f=fixture();f.state.user.app_metadata.roof_partner_ref={code:'aireceptionists'};f.state.user.user_metadata={partner_ref:'changed'};
 assert.equal((await f.card(post(start(FOUNDING_TERMS)))).status,200);
 assert.equal(f.calls.checkouts[0].p.metadata.partner_ref,'aireceptionists');assert.equal(f.calls.checkouts[0].p.setup_intent_data.metadata.partner_ref,'aireceptionists');
 assert.equal((await f.bill(post({reservation_id:'offline_reservation'},true))).status,200);
 assert.equal(f.calls.subscriptions[0].p.metadata.partner_ref,'aireceptionists');
 assert.equal(f.state.user.app_metadata.roof_partner_ref.code,'aireceptionists');
});
