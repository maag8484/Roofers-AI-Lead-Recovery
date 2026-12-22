import {serviceClient,getUser,isAdminUser} from '../_shared/supabase.ts';
import {stripe,STRIPE_MODE} from '../_shared/stripe.ts';
import {json,handleOptions} from '../_shared/cors.ts';
import {createPartnerStatementHandler} from '../_shared/partner-statement.mjs';
const privateJson=(body:unknown,status=200)=>{const r=json(body,status);r.headers.set('Cache-Control','no-store');return r;};
Deno.serve(createPartnerStatementHandler({db:serviceClient(),stripe,getUser,isAdmin:isAdminUser,live:STRIPE_MODE==='live',json:privateJson,handleOptions}));
