-- Attribution is commercial reporting data, never an access or billing grant.
-- Pin the incoming signup code once; later user_metadata edits cannot reassign it.
create function public.capture_roof_partner_ref() returns trigger
language plpgsql security invoker set search_path='' as $$
declare code text := new.raw_user_meta_data->>'partner_ref';
begin
  if new.raw_user_meta_data->>'signup_app'='roof_ai' and code ~ '^[A-Za-z0-9_-]{1,64}$' then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data,'{}'::jsonb) || jsonb_build_object(
      'roof_partner_ref',jsonb_build_object('code',code,'captured_at',coalesce(new.created_at,now()),'source','signup'));
  end if;
  return new;
end;
$$;
revoke all on function public.capture_roof_partner_ref() from public,anon,authenticated;
create trigger capture_roof_partner_ref before insert on auth.users
for each row execute function public.capture_roof_partner_ref();

-- Preserve valid earlier Roof AI signup attribution, without changing any
-- existing protected attribution or another app sharing this Auth project.
update auth.users u set raw_app_meta_data=coalesce(u.raw_app_meta_data,'{}'::jsonb)||jsonb_build_object(
 'roof_partner_ref',jsonb_build_object('code',u.raw_user_meta_data->>'partner_ref','captured_at',u.created_at,'source','legacy_signup'))
where u.raw_user_meta_data->>'partner_ref' ~ '^[A-Za-z0-9_-]{1,64}$'
 and coalesce(u.raw_user_meta_data->>'signup_app','')<>'studymoxie'
 and not coalesce(u.raw_app_meta_data,'{}'::jsonb) ? 'roof_partner_ref'
 and exists(select 1 from public.profiles p where p.id=u.id);

create table public.roof_referral_partners (
 code text primary key check(code ~ '^[A-Za-z0-9_-]{1,64}$'),
 display_name text not null,
 commission_bps integer not null check(commission_bps between 0 and 10000)
);
alter table public.roof_referral_partners enable row level security;
revoke all on public.roof_referral_partners from public,anon,authenticated,service_role;
grant select on public.roof_referral_partners to service_role;
insert into public.roof_referral_partners values ('aireceptionists','AIreceptionists.cc',3000);

