-- =====================================================================
-- Phase 2: boda boda riders and their routes.
-- Run this ONCE in Supabase -> SQL Editor on a database that already has
-- schema.sql. (A fresh install runs schema.sql, seed.sql, then this file.)
--
-- Safety rule: a rider only appears on the site once an admin has
--   1. approved the listing (status = 'approved') AND
--   2. met the rider in person and checked ID, bike and plate
--      (verified = true).
-- =====================================================================

-- ---------- Extra rider details --------------------------------------
alter table public.boda_info
  add column if not exists plate            text,
  add column if not exists passenger_helmet boolean not null default false;

alter table public.boda_info alter column plate set not null;

alter table public.boda_info drop constraint if exists boda_info_plate_chk;
alter table public.boda_info add constraint boda_info_plate_chk
  check (plate ~ '^[A-Z0-9]{5,10}$');
alter table public.boda_info drop constraint if exists boda_info_stage_chk;
alter table public.boda_info add constraint boda_info_stage_chk
  check (char_length(base_stage) between 2 and 80);
alter table public.boda_info drop constraint if exists boda_info_hours_chk;
alter table public.boda_info add constraint boda_info_hours_chk
  check (hours is null or hours in ('day', 'night', 'both'));
alter table public.boda_info drop constraint if exists boda_info_services_chk;
alter table public.boda_info add constraint boda_info_services_chk
  check (services <@ array['passengers', 'parcels', 'errands']::text[]);

alter table public.boda_routes
  add column if not exists fare_ksh smallint,
  add column if not exists sort     smallint not null default 0;
alter table public.boda_routes drop constraint if exists boda_routes_fare_chk;
alter table public.boda_routes add constraint boda_routes_fare_chk
  check (fare_ksh is null or fare_ksh between 10 and 5000);
alter table public.boda_routes drop constraint if exists boda_routes_places_chk;
alter table public.boda_routes add constraint boda_routes_places_chk
  check (char_length(from_place) between 2 and 60 and char_length(to_place) between 2 and 60);
create index if not exists boda_routes_provider_idx on public.boda_routes(provider_id);

-- ---------- Fundi search shows fundis only ---------------------------
create or replace view public.provider_cards with (security_invoker = true) as
select
  p.id, p.type, p.name, p.business_name, p.ward_id, w.name as ward_name, p.area,
  p.bio, p.years_experience, p.available, p.verified, p.created_at,
  coalesce(array_agg(distinct c.id)        filter (where c.id is not null), '{}') as category_ids,
  coalesce(array_agg(distinct c.domain_id) filter (where c.id is not null), '{}') as domain_ids,
  coalesce(array_agg(distinct c.name)      filter (where c.id is not null), '{}') as category_names,
  (select ph.path from public.portfolio_photos ph
     where ph.provider_id = p.id order by ph.sort limit 1) as cover_path,
  exists (select 1 from public.certifications ce
     where ce.provider_id = p.id and ce.admin_checked) as certified,
  lower(concat_ws(' ', p.name, p.business_name, p.area, p.bio, w.name,
        string_agg(concat_ws(' ', c.name, c.name_sw, c.keywords), ' '))) as search_text
from public.providers p
join public.wards w on w.id = p.ward_id
left join public.provider_categories pc on pc.provider_id = p.id
left join public.categories c on c.id = pc.category_id
where p.status = 'approved' and p.type = 'fundi'
group by p.id, w.name;

-- ---------- Public list of riders ------------------------------------
create or replace view public.boda_cards with (security_invoker = true) as
select
  p.id, p.name, p.phone, p.whatsapp, p.ward_id, w.name as ward_name, p.area, p.bio,
  p.available, p.verified, p.created_at,
  b.base_stage, b.hours, b.services, b.plate, b.passenger_helmet,
  coalesce((select jsonb_agg(jsonb_build_object('from', r.from_place, 'to', r.to_place, 'fare', r.fare_ksh)
                             order by r.sort)
            from public.boda_routes r where r.provider_id = p.id), '[]'::jsonb) as routes,
  lower(concat_ws(' ', p.name, p.area, w.name, b.base_stage,
        (select string_agg(r.from_place || ' ' || r.to_place, ' ')
           from public.boda_routes r where r.provider_id = p.id))) as search_text
from public.providers p
join public.wards w     on w.id = p.ward_id
join public.boda_info b on b.provider_id = p.id
where p.type = 'boda' and p.status = 'approved' and p.verified;

grant select on public.boda_cards to anon, authenticated;

-- ---------- Rider sign-up --------------------------------------------
-- Always creates a PENDING, UNVERIFIED listing.
create or replace function public.submit_boda(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id   uuid := (p->>'id')::uuid;
  plate_n  text := upper(regexp_replace(coalesce(p->>'plate', ''), '[^A-Za-z0-9]', '', 'g'));
  svc      text[];
  route    jsonb;
  n_routes int := jsonb_array_length(coalesce(p->'routes', '[]'));
  i        int := 0;
begin
  if coalesce((p->>'consent')::boolean, false) is not true then
    raise exception 'Consent is required';
  end if;
  if exists (select 1 from providers where id = new_id) then
    raise exception 'Listing already exists';
  end if;
  if n_routes not between 1 and 8 then
    raise exception 'Add between 1 and 8 routes';
  end if;

  select coalesce(array_agg(distinct x), '{}') into svc
  from jsonb_array_elements_text(coalesce(p->'services', '[]')) x;

  insert into providers (id, type, name, phone, whatsapp, ward_id, area, bio, status, consent_at)
  values (
    new_id, 'boda',
    btrim(p->>'name'),
    normalize_ke_phone(p->>'phone'),
    normalize_ke_phone(nullif(p->>'whatsapp', '')),
    (p->>'ward_id')::smallint,
    nullif(btrim(p->>'area'), ''),
    nullif(btrim(p->>'bio'), ''),
    'pending',
    now()
  );

  insert into boda_info (provider_id, base_stage, hours, services, plate, passenger_helmet)
  values (
    new_id,
    btrim(p->>'base_stage'),
    nullif(p->>'hours', ''),
    svc,
    plate_n,
    coalesce((p->>'passenger_helmet')::boolean, false)
  );

  for route in select * from jsonb_array_elements(p->'routes') loop
    insert into boda_routes (provider_id, from_place, to_place, fare_ksh, sort)
    values (new_id, btrim(route->>'from'), btrim(route->>'to'),
            nullif(route->>'fare', '')::smallint, i);
    i := i + 1;
  end loop;

  return new_id;
end $$;

revoke all on function public.submit_boda(jsonb) from public;
grant execute on function public.submit_boda(jsonb) to anon, authenticated;
