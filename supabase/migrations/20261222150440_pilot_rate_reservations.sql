-- The agreed rate is immutable and never derived from user-editable metadata.
create table public.roof_pilot_quotes (
  reservation_id text primary key check (reservation_id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  user_id uuid not null unique references auth.users(id),
  customer_id text not null unique check (customer_id ~ '^cus_[a-zA-Z0-9]+$'),
  plan text not null check (plan in ('founding','standard')),
  monthly_cents integer not null,
  terms_version text not null,
  created_at timestamptz not null default now(),
  check ((plan='founding' and monthly_cents=19900 and terms_version='pilot-14d-40calls-199-card-v4')
      or (plan='standard' and monthly_cents=29900 and terms_version='pilot-14d-40calls-299-card-v1'))
);
alter table public.roof_pilot_quotes enable row level security;
revoke all on public.roof_pilot_quotes from public,anon,authenticated,service_role;
grant select,insert on public.roof_pilot_quotes to service_role;

-- Preserve any already verified, active agreements created before rate quotes.
insert into public.roof_pilot_quotes (reservation_id,user_id,customer_id,plan,monthly_cents,terms_version)
select u.raw_app_meta_data->'roof_founding_offer'->>'reservation_id',u.id,
  u.raw_app_meta_data->'roof_founding_offer'->>'stripe_customer_id',
  'founding',19900,'pilot-14d-40calls-199-card-v4'
from auth.users u
where u.raw_app_meta_data->'roof_founding_offer'->>'status'='reserved'
  and u.raw_app_meta_data->'roof_founding_offer'->>'card_verified'='true'
  and u.raw_app_meta_data->'roof_founding_offer'->>'version'='pilot-14d-40calls-199-card-v4'
  and u.raw_app_meta_data->'roof_founding_offer'->>'user_id'=u.id::text;

-- Count unbilled rate reservations as well as Stripe redemptions, so ten
-- concurrent pilots cannot accidentally promise an eleventh founding discount.
-- The local ten-quote ceiling also covers a privately honored legacy agreement.
create function public.roof_pilot_founder_capacity(p_redeemed integer)
returns integer language sql stable security invoker set search_path='' as $$
  select greatest(0,least(10-count(*),10-greatest(0,p_redeemed)-count(*) filter (
    where not exists (select 1 from public.roof_founder_activations a
      where a.reservation_id=q.reservation_id and a.stripe_subscription_id is not null)
  )))::integer
  from public.roof_pilot_quotes q where q.plan='founding';
$$;
revoke all on function public.roof_pilot_founder_capacity(integer) from public,anon,authenticated;
grant execute on function public.roof_pilot_founder_capacity(integer) to service_role;

create function public.reserve_roof_pilot_quote(p_user uuid,p_customer text,p_reservation text,p_redeemed integer,p_expected_terms text)
returns setof public.roof_pilot_quotes language plpgsql security invoker set search_path='' as $$
declare q public.roof_pilot_quotes%rowtype; chosen_plan text; chosen_terms text;
begin
  perform pg_advisory_xact_lock(73016222);
  select * into q from public.roof_pilot_quotes where reservation_id=p_reservation;
  if found then
    if q.user_id<>p_user or q.customer_id<>p_customer then raise exception 'quote_owner_mismatch'; end if;
    return next q; return;
  end if;
  chosen_plan := case when public.roof_pilot_founder_capacity(p_redeemed)>0 then 'founding' else 'standard' end;
  chosen_terms := case when chosen_plan='founding' then 'pilot-14d-40calls-199-card-v4' else 'pilot-14d-40calls-299-card-v1' end;
  if chosen_terms is distinct from p_expected_terms then raise exception 'quote_changed'; end if;
  insert into public.roof_pilot_quotes (reservation_id,user_id,customer_id,plan,monthly_cents,terms_version)
  values (p_reservation,p_user,p_customer,chosen_plan,case when chosen_plan='founding' then 19900 else 29900 end,chosen_terms)
  returning * into q;
  return next q;
end;
$$;
revoke all on function public.reserve_roof_pilot_quote(uuid,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.reserve_roof_pilot_quote(uuid,text,text,integer,text) to service_role;

alter table public.roof_founder_activations drop constraint roof_founder_activations_consent_version_check;
alter table public.roof_founder_activations add constraint roof_founder_activations_consent_version_check
  check (consent_version in ('pilot-14d-40calls-199-card-v4','pilot-14d-40calls-299-card-v1'));
