import {loadPartnerCustomers} from './partner-roster.mjs';
const id = value => typeof value==='string' ? value : value?.id;
export function monthWindow(month) {
  if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month||''))throw Error('Use YYYY-MM');
  const start=Date.parse(month+'-01T00:00:00Z')/1000;
  const date=new Date(start*1000);date.setUTCMonth(date.getUTCMonth()+1);
  return {gte:start,lt:date.getTime()/1000};
}
async function pages(list,params) {
  const out=[];let after;
  for(let n=0;n<100;n++){
    const p=await list({...params,limit:100,...(after?{starting_after:after}:{})});
    out.push(...p.data);
    if(!p.has_more)return out;
    const next=p.data.at(-1)?.id;if(!next || next===after)throw Error('Incomplete Stripe pagination');after=next;
  }
  throw Error('Statement too large; no partial totals returned');
}
// Read-only cash-basis statement. Unusual invoices are held for review, never
// converted to fabricated zero revenue or an automatically payable commission.
export async function buildPartnerStatement({stripe,customers,partner,month,live,now=Date.now()}) {
  const window=monthWindow(month),rows=[],review=[],owners=new Map(),summaries=new Map();
  for(const customer of customers){
    if(!summaries.has(customer.user_id))summaries.set(customer.user_id,{...customer,stripe_customer_ids:[],collected_fee_cents:0,refunded_fee_cents:0});
    const summary=summaries.get(customer.user_id),cid=customer.stripe_customer_id;
    if(cid){if(owners.has(cid)&&owners.get(cid).user_id!==customer.user_id)throw Error('Conflicting Stripe customer ownership');owners.set(cid,customer);if(!summary.stripe_customer_ids.includes(cid))summary.stripe_customer_ids.push(cid);}
  }
  const invoices=new Map();
  const invoiceFor=async charge=>{
    const customer=owners.get(id(charge.customer));if(!customer || !id(charge.invoice))return null;
    const invoiceId=id(charge.invoice);
    if(!invoices.has(invoiceId))invoices.set(invoiceId,await stripe.invoices.retrieve(invoiceId));
    const invoice=invoices.get(invoiceId);
    if(!id(invoice.subscription))return null; // One-off packs and other payments excluded.
    const hold=reason=>{review.push({user_id:customer.user_id,stripe_customer_id:id(charge.customer),charge_id:charge.id,invoice_id:invoiceId,reason});return null;};
    if(charge.disputed)return hold('Disputed charge: reconcile before paying commission');
    if(invoice.livemode!==live || id(invoice.customer)!==id(charge.customer))return hold('Invoice ownership/mode mismatch');
    if(invoice.currency!=='usd' || charge.currency!=='usd')return hold('Non-USD invoice requires a separate statement');
    const lines=invoice.lines?.has_more ? await pages(p=>stripe.invoices.listLineItems(invoiceId,p),{}) : invoice.lines?.data;
    if(!lines?.length || lines.some(l=>l.type!=='subscription' || l.price?.recurring?.interval!=='month'))return hold('Mixed or non-monthly invoice: allocate subscription fees manually');
    if(invoice.status!=='paid' || invoice.paid_out_of_band || invoice.starting_balance || invoice.amount_paid!==invoice.total ||
       charge.amount_captured!==invoice.amount_paid || id(invoice.charge)!==charge.id ||
       !Number.isSafeInteger(invoice.total_excluding_tax) || invoice.total_excluding_tax<0 || invoice.total_excluding_tax>invoice.total || !invoice.total)
      return hold('Partial, credit-funded, out-of-band or unmatched payment requires reconciliation');
    const paidAt=invoice.status_transitions?.paid_at;
    if(!Number.isFinite(paidAt) || new Date(paidAt*1000).toISOString().slice(0,7)!==new Date(charge.created*1000).toISOString().slice(0,7))
      return hold('Payment confirmation and charge fall in different months');
    return {invoice,customer,fee:invoice.total_excluding_tax};
  };
  if(owners.size){
    const charges=await pages(p=>stripe.charges.list(p),{created:window});
    const seen=new Set();
    for(const charge of charges){
      if(seen.has(charge.id) || !owners.has(id(charge.customer)) || charge.livemode!==live || charge.status!=='succeeded' || !charge.paid || !charge.captured)continue;
      seen.add(charge.id);
      const match=await invoiceFor(charge);if(!match)continue;
      rows.push({type:'collection',id:charge.id,created:charge.created,user_id:match.customer.user_id,stripe_customer_id:id(charge.customer),invoice_id:match.invoice.id,fee_cents:match.fee});
      summaries.get(match.customer.user_id).collected_fee_cents+=match.fee;
    }
    // Refunds of earlier months' payments belong in the month of the refund.
    const refunds=await pages(p=>stripe.refunds.list(p),{created:window});const seenRefunds=new Set();
    for(const refund of refunds){
      if(seenRefunds.has(refund.id) || refund.status!=='succeeded')continue;seenRefunds.add(refund.id);
      const charge=await stripe.charges.retrieve(id(refund.charge));
      if(!owners.has(id(charge.customer)) || charge.livemode!==live)continue;
      const match=await invoiceFor(charge);if(!match)continue;
      if(refund.currency!=='usd' || !Number.isSafeInteger(refund.amount) || refund.amount<0 || refund.amount>match.invoice.total)throw Error('Invalid refund amount');
      // Refunds have no fee/tax split. State the proportional allocation policy.
      const fee=Math.round(refund.amount*match.fee/match.invoice.total);
      rows.push({type:'refund',id:refund.id,created:refund.created,user_id:match.customer.user_id,stripe_customer_id:id(charge.customer),invoice_id:match.invoice.id,fee_cents:-fee});
      summaries.get(match.customer.user_id).refunded_fee_cents+=fee;
    }
    // Disputes opened this month may concern an earlier month's commission.
    const disputes=await pages(p=>stripe.disputes.list(p),{created:window});
    for(const dispute of disputes){const charge=await stripe.charges.retrieve(id(dispute.charge));if(owners.has(id(charge.customer)) && charge.livemode===live && id(charge.invoice))review.push({user_id:owners.get(id(charge.customer)).user_id,charge_id:charge.id,dispute_id:dispute.id,reason:'Dispute opened this month: reconcile prior commission and any later recovery manually'});}
  }
  const customerRows=[...summaries.values()].map(c=>{const {stripe_customer_id,...rest}=c;return {...rest,net_fee_cents:c.collected_fee_cents-c.refunded_fee_cents,commission_cents:Math.round((c.collected_fee_cents-c.refunded_fee_cents)*partner.commission_bps/10000)};});
  const total=key=>customerRows.reduce((n,c)=>n+c[key],0);
  return {ref:partner.code,partner:partner.display_name,month,currency:'usd',timezone:'UTC',generated_at:new Date(now).toISOString(),
    commission_bps:partner.commission_bps,period_complete:now/1000>=window.lt,review_required:review.length>0,
    basis:'Captured, succeeded Stripe subscription charges; discounts reflected; tax and one-off packs excluded; successful refunds deducted in refund month with proportional fee/tax allocation; before Stripe processing fees. Disputes and unusual payments require review. No payouts performed.',
    totals:{collected_fee_cents:total('collected_fee_cents'),refunded_fee_cents:total('refunded_fee_cents'),net_fee_cents:total('net_fee_cents'),commission_cents:total('commission_cents')},customers:customerRows,transactions:rows,review};
}
export function createPartnerStatementHandler({db,stripe,getUser,isAdmin,live,json,handleOptions}) {
 return async req=>{
  const pre=handleOptions(req);if(pre)return pre;
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  const {user}=await getUser(req);if(!user)return json({error:'Sign in required'},401);
  if(!await isAdmin(user.id))return json({error:'Admin access required'},403);
  const input=await req.json().catch(()=>null);
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(input?.ref||''))return json({error:'Invalid ref code'},400);
  try{monthWindow(input.month);}catch{return json({error:'Use a valid month YYYY-MM'},400);}
  try{
   const {data:partner,error}=await db.from('roof_referral_partners').select('*').eq('code',input.ref).maybeSingle();
   if(error)throw error;if(!partner)return json({error:'No approved commission agreement for this code'},404);
   const customers=await loadPartnerCustomers(db,input.ref);
   return json(await buildPartnerStatement({stripe,customers,partner,month:input.month,live}));
  }catch{return json({error:'Statement unavailable. No partial totals returned; retry or review Stripe.'},503);}
 };
}
