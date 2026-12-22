// Use the existing server-only Auth Admin API; do not widen SELECT on auth.users.
async function allRows(db,table,columns,ids,order){
 const out=[];
 for(let page=0;page<100;page++){
  const {data,error}=await db.from(table).select(columns).in('user_id',ids).order(order).range(page*1000,page*1000+999);
  if(error)throw error;out.push(...data);if(data.length<1000)return out;
 }
 throw Error('Roster query too large');
}
export async function loadPartnerCustomers(db,ref){
 const users=[];
 for(let page=1;page<=100;page++){
  const {data,error}=await db.auth.admin.listUsers({page,perPage:1000});if(error)throw error;
  users.push(...data.users.filter(u=>u.app_metadata?.roof_partner_ref?.code===ref));
  if(data.nextPage==null && (!data.lastPage || page>=data.lastPage) && data.users.length<1000)break;if(page===100)throw Error('Incomplete auth roster');
 }
 const result=[];
 for(let offset=0;offset<users.length;offset+=100){
  const chunk=users.slice(offset,offset+100),ids=chunk.map(u=>u.id);
  const [companies,subscriptions,quotes]=await Promise.all([
   allRows(db,'roofing_companies','id,user_id,company_name',ids,'id'),
   allRows(db,'subscriptions','id,user_id,stripe_customer_id',ids,'id'),
   allRows(db,'roof_pilot_quotes','reservation_id,user_id,customer_id',ids,'reservation_id')]);
  for(const user of chunk){
   const customers=new Set([user.app_metadata?.roof_founding_offer?.stripe_customer_id,
    ...subscriptions.filter(s=>s.user_id===user.id).map(s=>s.stripe_customer_id),...quotes.filter(q=>q.user_id===user.id).map(q=>q.customer_id)].filter(id=>/^cus_[a-zA-Z0-9]+$/.test(id||'')));
   const base={user_id:user.id,email:user.email,company_name:companies.find(c=>c.user_id===user.id)?.company_name||'',ref_code:ref};
   if(!customers.size)result.push({...base,stripe_customer_id:null});
   for(const id of customers)result.push({...base,stripe_customer_id:id});
  }
 }
 return result;
}
