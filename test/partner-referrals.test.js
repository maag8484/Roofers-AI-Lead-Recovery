import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {referralCode,REFERRAL_TTL_MS} from '../src/lib/partnerReferral.js';
import {serverPartnerRef} from '../supabase/functions/_shared/partner-attribution.mjs';
import {loadPartnerCustomers} from '../supabase/functions/_shared/partner-roster.mjs';
import {buildPartnerStatement,createPartnerStatementHandler,monthWindow} from '../supabase/functions/_shared/partner-statement.mjs';
const now=Date.now();
test('90-day last-partner attribution crosses pages, expires without renewal and rejects invalid refs',()=>{
 const dom=new JSDOM('',{url:'https://www.roofaileadrecovery.com/resources/?ref=aireceptionists'}),s=dom.window.localStorage,d=dom.window.document;
 const landing={search:'?ref=aireceptionists',protocol:'https:'},plain={search:'',protocol:'https:'};
 assert.equal(referralCode(landing,s,d,now),'aireceptionists');
 assert.equal(referralCode(plain,s,d,now+REFERRAL_TTL_MS-1),'aireceptionists');
 assert.equal(JSON.parse(s.getItem('roof_ai_partner_ref')).expiresAt,now+REFERRAL_TTL_MS);
 assert.equal(referralCode({search:'?ref=second_partner',protocol:'https:'},s,d,now+1000),'second_partner');
 assert.equal(referralCode({search:'?ref=<script>'},s,d,now+2000),'second_partner');
 assert.equal(referralCode(plain,s,d,now+REFERRAL_TTL_MS+1001),null);dom.window.close();
});
test('cookie fallback survives denied local storage and does not extend expiry',()=>{
 const dom=new JSDOM('',{url:'https://www.roofaileadrecovery.com/'}),d=dom.window.document;
 const denied={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 assert.equal(referralCode({search:'?ref=aireceptionists',protocol:'https:'},denied,d,now),'aireceptionists');
 assert.equal(referralCode({search:'',protocol:'https:'},denied,d,now+10000),'aireceptionists');
 assert.equal(referralCode({search:''},denied,d,now+REFERRAL_TTL_MS+1),null);dom.window.close();
});
test('expired and unversioned legacy storage cannot create indefinite attribution',()=>{
 const s={getItem:()=> 'OLD_PARTNER',setItem(){},removeItem(){}};
 assert.equal(referralCode({search:''},s,undefined,now),null);
});
test('billing attribution comes from the protected signup snapshot only',()=>{
 assert.deepEqual(serverPartnerRef({app_metadata:{roof_partner_ref:{code:'aireceptionists'}},user_metadata:{partner_ref:'poacher'}}),{partner_ref:'aireceptionists'});
 assert.deepEqual(serverPartnerRef({user_metadata:{partner_ref:'poacher'}}),{});
});
function rosterDb(){
 const data={roofing_companies:[{id:'company',user_id:'u1',company_name:'Offline Roofing'}],subscriptions:[{id:'subrow',user_id:'u1',stripe_customer_id:'cus_offline'}],roof_pilot_quotes:[{reservation_id:'r',user_id:'u1',customer_id:'cus_offline'}]};
 return {auth:{admin:{listUsers:async()=>({data:{users:[{id:'u1',email:'owner@offline.invalid',app_metadata:{roof_partner_ref:{code:'aireceptionists'}},user_metadata:{partner_ref:'changed'}},{id:'u2',user_metadata:{partner_ref:'aireceptionists'},app_metadata:{}}]},error:null})}},
 from(table){const chain={select(){return chain;},in(){return chain;},order(){return chain;},range:async()=>({data:data[table],error:null})};return chain;}};
}
test('report roster lists signup-attributed customers once through pilot-to-paid conversion; editable claims do not count',async()=>{
 const customers=await loadPartnerCustomers(rosterDb(),'aireceptionists');
 assert.equal(customers.length,1);assert.equal(customers[0].user_id,'u1');assert.equal(customers[0].stripe_customer_id,'cus_offline');assert.equal(customers[0].ref_code,'aireceptionists');
});
const partner={code:'aireceptionists',display_name:'AIreceptionists.cc',commission_bps:3000};
const created=Date.parse('2026-12-10T12:00:00Z')/1000;
function stripeFixture(){
 const invoice={id:'in_offline',customer:'cus_offline',subscription:'sub_offline',charge:'ch_offline',livemode:false,currency:'usd',status:'paid',amount_paid:21900,total:21900,total_excluding_tax:19900,starting_balance:0,paid_out_of_band:false,
 status_transitions:{paid_at:created},lines:{data:[{id:'line',type:'subscription',price:{recurring:{interval:'month'}}}],has_more:false}};
 const charge={id:'ch_offline',customer:'cus_offline',invoice:'in_offline',created,livemode:false,currency:'usd',status:'succeeded',paid:true,captured:true,amount_captured:21900,disputed:false};
 const state={invoice,charge,refunds:[],disputes:[],charges:[charge]};
 const stripe={charges:{list:async()=>({data:state.charges,has_more:false}),retrieve:async()=>charge},invoices:{retrieve:async()=>invoice},refunds:{list:async()=>({data:state.refunds,has_more:false})},disputes:{list:async()=>({data:state.disputes,has_more:false})}};
 return {state,stripe};
}
async function report(f,month='2026-12'){
 return buildPartnerStatement({stripe:f.stripe,customers:await loadPartnerCustomers(rosterDb(),'aireceptionists'),partner,month,live:false,now:Date.parse('2027-01-02T12:00:00Z')});
}
test('statement uses collected discounted fees, excludes tax and calculates the 30% share',async()=>{
 const r=await report(stripeFixture());assert.equal(r.customers[0].ref_code,'aireceptionists');assert.equal(r.totals.collected_fee_cents,19900);assert.equal(r.totals.commission_cents,5970);assert.equal(r.period_complete,true);assert.equal(r.review_required,false);
});
test('refund in a later month adjusts prior collections, with explicit proportional tax allocation',async()=>{
 const f=stripeFixture();f.state.charges=[];f.state.refunds=[{id:'re_offline',charge:'ch_offline',created:created+31*86400,status:'succeeded',currency:'usd',amount:10950}];
 const r=await report(f,'2027-01');assert.equal(r.totals.collected_fee_cents,0);assert.equal(r.totals.refunded_fee_cents,9950);assert.equal(r.totals.commission_cents,-2985);
});
test('failed payments and one-off pack purchases never enter subscription fee commission',async()=>{
 for(const mutate of [f=>{f.state.charge.status='failed';},f=>{f.state.invoice.subscription=null;}]){const f=stripeFixture();mutate(f);const r=await report(f);assert.equal(r.totals.commission_cents,0);}
});
test('partial payments, disputed charges and mixed invoices require review rather than fabricated payable amounts',async()=>{
 for(const mutate of [f=>{f.state.charge.amount_captured=5000;},f=>{f.state.charge.disputed=true;},f=>{f.state.invoice.lines.data.push({type:'invoiceitem'});}]){
  const f=stripeFixture();mutate(f);const r=await report(f);assert.equal(r.review_required,true);assert.equal(r.totals.commission_cents,0);
 }
});
test('Stripe pagination, duplicates and incomplete month are handled explicitly',async()=>{
 const f=stripeFixture();let pages=0;f.stripe.charges.list=async p=>{pages++;return p.starting_after?{data:[f.state.charge],has_more:false}:{data:[f.state.charge],has_more:true};};
 const r=await report(f);assert.equal(pages,2);assert.equal(r.transactions.length,1);
 const current=await buildPartnerStatement({stripe:f.stripe,customers:[],partner,month:'2026-12',live:false,now:created*1000});assert.equal(current.period_complete,false);
 assert.throws(()=>monthWindow('2026-13'));assert.deepEqual(monthWindow('2026-12'),{gte:1796083200,lt:1798761600});
});
test('authenticated non-admins and anonymous callers cannot read statements',async()=>{
 for(const user of [null,{id:'not-admin'}]){
 const handler=createPartnerStatementHandler({getUser:async()=>({user}),isAdmin:async()=>false,json:(b,s=200)=>Response.json(b,{status:s}),handleOptions:()=>null});
 const r=await handler(new Request('https://offline.invalid',{method:'POST',body:'{}'}));assert.equal(r.status,user?403:401);
 }
});
test('Stripe or roster failures return an error, never a zero/partial statement',async()=>{
 const handler=createPartnerStatementHandler({getUser:async()=>({user:{id:'admin'}}),isAdmin:async()=>true,handleOptions:()=>null,json:(b,s=200)=>Response.json(b,{status:s}),
 db:{from:()=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({data:partner})}),auth:{admin:{listUsers:async()=>({error:Error('offline failure')})}}}});
 const r=await handler(new Request('https://offline.invalid',{method:'POST',body:JSON.stringify({ref:'aireceptionists',month:'2026-12'})}));assert.equal(r.status,503);assert.equal((await r.json()).totals,undefined);
});
test('admin endpoint returns ref-tagged customers with actual mocked Stripe collections; API failure is not zero',async()=>{
 const db=rosterDb(),from=db.from;db.from=t=>t==='roof_referral_partners'?{select(){return this;},eq(){return this;},maybeSingle:async()=>({data:partner})}:from(t);
 const f=stripeFixture();const handler=createPartnerStatementHandler({db,stripe:f.stripe,getUser:async()=>({user:{id:'admin'}}),isAdmin:async()=>true,live:false,handleOptions:()=>null,json:(b,s=200)=>Response.json(b,{status:s})});
 const req=()=>new Request('https://offline.invalid',{method:'POST',body:JSON.stringify({ref:'aireceptionists',month:'2026-12'})});
 const r=await handler(req());assert.equal(r.status,200);assert.equal((await r.json()).customers[0].ref_code,'aireceptionists');
 f.stripe.charges.list=async()=>{throw Error('Stripe unavailable');};
 const failed=await handler(req());assert.equal(failed.status,503);assert.equal((await failed.json()).totals,undefined);
});
