import {useState} from 'react';
import {supabase} from '@/lib/supabase';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
const previousMonth=()=>{const date=new Date();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()-1);return date.toISOString().slice(0,7);};
export default function PartnerStatementsPage(){
 const [ref,setRef]=useState('aireceptionists'),[month,setMonth]=useState(previousMonth),[report,setReport]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function run(e){e.preventDefault();setBusy(true);setReport(null);setError('');try{const {data,error}=await supabase.functions.invoke('partner-statement',{body:{ref,month}});if(error || data?.error)throw Error(data?.error||'Could not generate statement. Confirm admin access and retry.');setReport(data);}catch(e){setError(e.message);}finally{setBusy(false);}}
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`partner-${report.ref}-${report.month}.json`;a.click();URL.revokeObjectURL(url);}
 return <main className="space-y-6"><h1 className="text-2xl font-bold">Partner statements</h1><p>Read-only Stripe collections report. This does not send a statement or pay a partner.</p>
 <form onSubmit={run} className="flex flex-wrap items-end gap-3"><label>Partner ref code<Input value={ref} onChange={e=>setRef(e.target.value)} required /></label><label>Month (UTC)<Input type="month" value={month} onChange={e=>setMonth(e.target.value)} required /></label><Button disabled={busy}>{busy?'Reading Stripe…':'Generate statement'}</Button></form>
 {error&&<p role="alert">{error}</p>}{report&&<section className="space-y-4"><h2 className="text-xl font-bold">{report.partner} — {report.month}</h2>
 {!report.period_complete&&<p role="alert">This month is incomplete. Treat this as a provisional report.</p>}{report.review_required&&<p role="alert">Some transactions need reconciliation. Resolve the review items before approving a payout.</p>}
 <p>Collected subscription fees: {money(report.totals.collected_fee_cents)} · Refund adjustments: {money(report.totals.refunded_fee_cents)} · Net fees: {money(report.totals.net_fee_cents)} · {report.commission_bps/100}% share: {money(report.totals.commission_cents)}</p>
 <p className="text-sm">{report.basis}</p><Button onClick={download}>Download detailed JSON</Button>
 <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Customer</th><th>Email</th><th>Ref</th><th>Net fees</th><th>Share</th></tr></thead><tbody>{report.customers.map(c=><tr key={c.user_id}><td>{c.company_name||c.user_id}</td><td>{c.email}</td><td>{c.ref_code}</td><td>{money(c.net_fee_cents)}</td><td>{money(c.commission_cents)}</td></tr>)}</tbody></table></div>
 {!report.customers.length&&<p>No customers attributed to this ref code are recorded.</p>}{report.review.length>0&&<pre className="overflow-auto whitespace-pre-wrap text-sm">{JSON.stringify(report.review,null,2)}</pre>}
 </section>}</main>;
}
