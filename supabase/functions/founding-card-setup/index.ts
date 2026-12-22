import {handleOptions,json} from '../_shared/cors.ts';
import {getUser,serviceClient} from '../_shared/supabase.ts';
import {stripe,STRIPE_MODE} from '../_shared/stripe.ts';
import {createPilotCardHandler} from '../_shared/pilot-card-handler.mjs';
Deno.serve(createPilotCardHandler({db:serviceClient(),stripe,live:STRIPE_MODE==='live',
  env:(name:string)=>Deno.env.get(name),getUser,handleOptions,json}));
