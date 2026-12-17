-- =====================================================================
-- Matungulu Skills — database schema (Supabase / Postgres)
-- Run this whole file once in Supabase: SQL Editor -> New query -> Run.
-- Then run seed.sql, then phase2-boda.sql, then phase3-shop.sql.
--
-- Phase 1 uses: wards, domains, categories, providers (type 'fundi'),
--   provider_categories, portfolio_photos, certifications, reports.
-- Phase 2 (boda) and Phase 3 (marketplace) tables are created now so the
--   structure is ready, but the site does not write to them yet.
-- =====================================================================

-- ---------- Lookup tables -------------------------------------------
create table public.wards (
  id   smallint primary key,
  slug text not null unique,
  name text not null
);

create table public.domains (
  id      smallint primary key,
  slug    text not null unique,
  name    text not null,
  name_sw text,
  icon    text,
  sort    smallint not null default 0
);

create table public.categories (
  id        serial primary key,
  domain_id smallint not null references public.domains(id),
  slug      text not null unique,
  name      text not null,
  name_sw   text,
  keywords  text not null default '',   -- extra search words, incl. Kiswahili
  sort      smallint not null default 0
);

-- ---------- Providers (fundis, later also boda riders and sellers) --
create type public.provider_type  as enum ('fundi', 'boda', 'seller');
create type public.listing_status as enum ('pending', 'approved', 'hidden');

create table public.providers (
  id               uuid primary key default gen_random_uuid(),
  type             public.provider_type not null default 'fundi',
  name             text not null check (char_length(name) between 2 and 80),
  business_name    text check (char_length(business_name) <= 80),
  phone            text not null check (phone ~ '^\+254[17][0-9]{8}$'),
  whatsapp         text check (whatsapp ~ '^\+254[17][0-9]{8}$'),
  ward_id          smallint not null references public.wards(id),
  area             text check (char_length(area) <= 80),          -- village / market centre
  bio              text check (char_length(bio) <= 600),
  -- Optional experience: left NULL when the fundi doesn't fill it in,
  -- and the profile page simply doesn't show the section.
  years_experience smallint check (years_experience between 0 and 60),
  experience_text  text check (char_length(experience_text) <= 1000),
  available        boolean not null default true,
  status           public.listing_status not null default 'pending',
  verified         boolean not null default false,  -- met in person by a ward champion
  verified_by      text,
  verified_at      timestamptz,
  admin_notes      text,                            -- never shown publicly
  consent_at       timestamptz not null,            -- agreed to have contacts shown (Data Protection Act 2019)
  user_id          uuid references auth.users(id) on delete set null,  -- for logins in a later phase
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index providers_status_idx on public.providers(status);
create index providers_ward_idx   on public.providers(ward_id);

create table public.provider_categories (
  provider_id uuid not null references public.providers(id) on delete cascade,
  category_id int  not null references public.categories(id),
  primary key (provider_id, category_id)
);
create index provider_categories_cat_idx on public.provider_categories(category_id);

-- Optional work photos (max 6 per fundi, enforced in submit_listing)
create table public.portfolio_photos (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  path        text not null,          -- path inside the 'photos' storage bucket
  caption     text check (char_length(caption) <= 120),
  sort        smallint not null default 0
);

-- Optional certifications (max 5 per fundi)
create table public.certifications (
  id            uuid primary key default gen_random_uuid(),
  provider_id   uuid not null references public.providers(id) on delete cascade,
  name          text not null check (char_length(name) between 2 and 120),
  issuer        text check (char_length(issuer) <= 120),
  year          smallint check (year between 1960 and 2100),
  photo_path    text,
  admin_checked boolean not null default false   -- shows the "Certified" badge when true
);

-- Reports from residents ("this listing is fake / wrong number")
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  reason      text not null check (reason in ('wrong_number','fake','bad_service','inappropriate','other')),
  details     text check (char_length(details) <= 500),
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------- Phase 2: boda boda ---------------------------------------
create table public.boda_info (
  provider_id uuid primary key references public.providers(id) on delete cascade,
  base_stage  text not null,
  hours       text,                    -- e.g. 'day', 'night', '24/7'
  services    text[] not null default '{}'  -- passengers, parcels, deliveries
);

create table public.boda_routes (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  from_place  text not null,
  to_place    text not null
);

-- ---------- Phase 3: marketplace -------------------------------------
create table public.product_categories (
  id   serial primary key,
  slug text not null unique,
  name text not null,
  name_sw text
);

create type public.product_status as enum ('pending', 'active', 'sold', 'expired', 'hidden');

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid not null references public.providers(id) on delete cascade,
  category_id int not null references public.product_categories(id),
  ward_id     smallint not null references public.wards(id),
  title       text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 1000),
  price_kes   integer check (price_kes >= 0),
  condition   text check (condition in ('new', 'used')),
  status      public.product_status not null default 'pending',
  expires_at  timestamptz not null default now() + interval '60 days',
  created_at  timestamptz not null default now()
);

create table public.product_photos (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path       text not null,
  sort       smallint not null default 0
);

-- ---------- Search view ----------------------------------------------
-- One row per APPROVED provider with everything a search result card needs.
-- security_invoker = true means the row-level security rules below still apply.
create view public.provider_cards with (security_invoker = true) as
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
where p.status = 'approved'
group by p.id, w.name;

-- ---------- Row-level security ---------------------------------------
-- The public (anon key) can READ lookups and approved listings only.
-- Nobody can write directly; new listings go through submit_listing().
-- Admins work in the Supabase dashboard, which bypasses these rules.
alter table public.wards               enable row level security;
alter table public.domains             enable row level security;
alter table public.categories          enable row level security;
alter table public.providers           enable row level security;
alter table public.provider_categories enable row level security;
alter table public.portfolio_photos    enable row level security;
alter table public.certifications      enable row level security;
alter table public.reports             enable row level security;
alter table public.boda_info           enable row level security;
alter table public.boda_routes         enable row level security;
alter table public.product_categories  enable row level security;
alter table public.products            enable row level security;
alter table public.product_photos      enable row level security;

create policy "public read" on public.wards              for select using (true);
create policy "public read" on public.domains            for select using (true);
create policy "public read" on public.categories         for select using (true);
create policy "public read" on public.product_categories for select using (true);

create policy "public read approved" on public.providers
  for select using (status = 'approved');

create policy "public read approved" on public.provider_categories
  for select using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "public read approved" on public.portfolio_photos
  for select using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "public read approved" on public.certifications
  for select using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "public read approved" on public.boda_info
  for select using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "public read approved" on public.boda_routes
  for select using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));
create policy "public read active" on public.products
  for select using (status in ('active', 'sold') and expires_at > now());
create policy "public read active" on public.product_photos
  for select using (exists (select 1 from public.products x where x.id = product_id and x.status in ('active','sold')));

-- Anyone may file a report on an approved listing (no reading reports back).
create policy "anyone can report" on public.reports
  for insert with check (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));

grant select on public.provider_cards to anon, authenticated;

-- ---------- Helpers ---------------------------------------------------
-- Turn 0712 345 678 / 254712345678 / +254712345678 into +254712345678
create or replace function public.normalize_ke_phone(raw text)
returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(raw, ''), '[^0-9]', '', 'g');
begin
  if d = '' then return null; end if;
  if d ~ '^0[17][0-9]{8}$'   then return '+254' || substr(d, 2); end if;
  if d ~ '^254[17][0-9]{8}$' then return '+' || d; end if;
  if d ~ '^[17][0-9]{8}$'    then return '+254' || d; end if;
  raise exception 'Invalid Kenyan phone number: %', raw;
end $$;

-- Keep updated_at fresh when an admin edits a row
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger providers_touch before update on public.providers
  for each row execute function public.touch_updated_at();

-- ---------- Public submission ----------------------------------------
-- The "List my skill" form calls this. It always creates a PENDING listing,
-- so nothing appears on the site until an admin approves it.
-- Photos are uploaded first to storage under listings/<id>/..., and only
-- paths inside that folder are accepted.
create or replace function public.submit_listing(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id  uuid := (p->>'id')::uuid;
  prefix  text := 'listings/' || (p->>'id') || '/';
  cat_ids int[];
  photo   jsonb;
  cert    jsonb;
  i       int := 0;
begin
  if coalesce((p->>'consent')::boolean, false) is not true then
    raise exception 'Consent is required';
  end if;
  if exists (select 1 from providers where id = new_id) then
    raise exception 'Listing already exists';
  end if;

  select array_agg(distinct x::int) into cat_ids
  from jsonb_array_elements_text(coalesce(p->'category_ids', '[]')) x;
  if cat_ids is null or array_length(cat_ids, 1) not between 1 and 5 then
    raise exception 'Choose between 1 and 5 skills';
  end if;

  if jsonb_array_length(coalesce(p->'photos', '[]')) > 6 then
    raise exception 'At most 6 work photos';
  end if;
  if jsonb_array_length(coalesce(p->'certifications', '[]')) > 5 then
    raise exception 'At most 5 certifications';
  end if;

  insert into providers (id, type, name, business_name, phone, whatsapp, ward_id, area,
                         bio, years_experience, experience_text, status, consent_at)
  values (
    new_id, 'fundi',
    btrim(p->>'name'),
    nullif(btrim(p->>'business_name'), ''),
    normalize_ke_phone(p->>'phone'),
    normalize_ke_phone(nullif(p->>'whatsapp', '')),
    (p->>'ward_id')::smallint,
    nullif(btrim(p->>'area'), ''),
    nullif(btrim(p->>'bio'), ''),
    nullif(p->>'years_experience', '')::smallint,
    nullif(btrim(p->>'experience_text'), ''),
    'pending',
    now()
  );

  insert into provider_categories (provider_id, category_id)
  select new_id, unnest(cat_ids);

  for photo in select * from jsonb_array_elements(coalesce(p->'photos', '[]')) loop
    if left(photo->>'path', length(prefix)) <> prefix then
      raise exception 'Invalid photo path';
    end if;
    insert into portfolio_photos (provider_id, path, caption, sort)
    values (new_id, photo->>'path', nullif(btrim(photo->>'caption'), ''), i);
    i := i + 1;
  end loop;

  for cert in select * from jsonb_array_elements(coalesce(p->'certifications', '[]')) loop
    if nullif(cert->>'photo_path', '') is not null
       and left(cert->>'photo_path', length(prefix)) <> prefix then
      raise exception 'Invalid certificate photo path';
    end if;
    insert into certifications (provider_id, name, issuer, year, photo_path)
    values (new_id, btrim(cert->>'name'), nullif(btrim(cert->>'issuer'), ''),
            nullif(cert->>'year', '')::smallint, nullif(cert->>'photo_path', ''));
  end loop;

  return new_id;
end $$;

revoke all on function public.submit_listing(jsonb) from public;
grant execute on function public.submit_listing(jsonb) to anon, authenticated;

-- ---------- Photo storage --------------------------------------------
-- Public bucket; files are compressed in the browser to well under 400 KB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 409600, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Anyone can upload new files, but only into listings/<uuid>/ (no overwrite, no delete).
create policy "upload listing photos" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'listings'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
  );
