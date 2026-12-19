-- =====================================================================
-- Phase 3: marketplace ("Soko") — people in Matungulu selling clothes,
-- shoes, phones, furniture, farm produce and so on. No payments on the
-- site: buyers call or WhatsApp the seller.
--
-- Run this ONCE in Supabase -> SQL Editor, after schema.sql, seed.sql
-- and phase2-boda.sql.
--
-- How it works without logins:
--   * submit_product() creates a PENDING product and returns a secret
--     manage token. Only a SHA-256 hash of the token is stored.
--   * The seller keeps a private link (/shop/manage#<token>) to mark the
--     item sold, put it back, renew it for 60 days, or delete it.
--   * A product is public only when an admin set status = 'active'
--     (or the seller later marked it 'sold') and it has not expired.
-- =====================================================================

-- ---------- Categories -----------------------------------------------
alter table public.product_categories add column if not exists sort smallint not null default 0;

insert into public.product_categories (slug, name, name_sw, sort) values
  ('clothes',      'Clothes',              'Nguo',                 1),
  ('shoes',        'Shoes',                'Viatu',                2),
  ('phones',       'Phones & electronics', 'Simu na elektroniki',  3),
  ('household',    'Household items',      'Vitu vya nyumbani',    4),
  ('furniture',    'Furniture',            'Fanicha',              5),
  ('farm-produce', 'Farm produce',         'Mazao ya shamba',      6),
  ('livestock',    'Livestock & poultry',  'Mifugo na kuku',       7),
  ('building',     'Building materials',   'Vifaa vya ujenzi',     8),
  ('other',        'Other',                'Vingine',              9)
on conflict (slug) do update set name = excluded.name, name_sw = excluded.name_sw, sort = excluded.sort;

-- ---------- Extra product fields -------------------------------------
alter table public.products
  add column if not exists area              text check (char_length(area) <= 80),
  add column if not exists negotiable        boolean not null default false,
  add column if not exists manage_token_hash text,
  add column if not exists consent_at        timestamptz;
create index if not exists products_status_idx   on public.products(status, expires_at);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists product_photos_product_idx on public.product_photos(product_id);

-- The manage-token hash and consent time are never readable from the browser.
revoke select on public.products from anon, authenticated;
grant select (id, seller_id, category_id, ward_id, area, title, description, price_kes,
              negotiable, condition, status, expires_at, created_at)
  on public.products to anon, authenticated;

-- ---------- Public view -----------------------------------------------
-- Runs with the view owner's rights on purpose: sellers' own rows stay
-- private, and only the seller details a buyer needs are exposed here,
-- and only for live products.
create or replace view public.product_cards as
select
  x.id, x.seller_id, x.title, x.description, x.price_kes, x.negotiable, x.condition,
  x.status, x.created_at, x.expires_at, x.area,
  x.category_id, c.slug as category_slug, c.name as category_name,
  x.ward_id, w.slug as ward_slug, w.name as ward_name,
  s.name as seller_name, s.phone as seller_phone, s.whatsapp as seller_whatsapp,
  coalesce((select jsonb_agg(ph.path order by ph.sort) from public.product_photos ph
            where ph.product_id = x.id), '[]'::jsonb) as photo_paths,
  lower(concat_ws(' ', x.title, x.description, x.area, c.name, c.name_sw, w.name)) as search_text
from public.products x
join public.product_categories c on c.id = x.category_id
join public.wards w              on w.id = x.ward_id
join public.providers s          on s.id = x.seller_id
where x.status in ('active', 'sold') and x.expires_at > now();

grant select on public.product_cards to anon, authenticated;

-- ---------- Reports can point at a product -----------------------------
alter table public.reports add column if not exists product_id uuid references public.products(id) on delete cascade;
drop policy if exists "anyone can report" on public.reports;
create policy "anyone can report" on public.reports
  for insert with check (
    (product_id is null and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'))
    or exists (select 1 from public.products x
               where x.id = product_id and x.seller_id = provider_id
                 and x.status in ('active', 'sold') and x.expires_at > now())
  );

-- ---------- Product photos: products/<uuid>/... -------------------------
drop policy if exists "upload product photos" on storage.objects;
create policy "upload product photos" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
  );

-- ---------- Posting an item -------------------------------------------
create or replace function public.submit_product(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id    uuid := (p->>'id')::uuid;
  prefix    text := 'products/' || (p->>'id') || '/';
  phone_n   text := normalize_ke_phone(p->>'phone');
  seller    uuid;
  token     text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  photo     text;
  i         int := 0;
  n_photos  int := jsonb_array_length(coalesce(p->'photos', '[]'));
begin
  if coalesce((p->>'consent')::boolean, false) is not true then
    raise exception 'Consent is required';
  end if;
  if exists (select 1 from products where id = new_id) then
    raise exception 'Item already exists';
  end if;
  if n_photos not between 1 and 4 then
    raise exception 'Add between 1 and 4 photos';
  end if;
  if nullif(p->>'price_kes', '') is null then
    raise exception 'Price is required';
  end if;

  -- One seller record per phone number; sellers never appear on their own.
  select id into seller from providers where type = 'seller' and phone = phone_n limit 1;
  if exists (select 1 from providers where id = seller and status = 'hidden') then
    raise exception 'This number cannot post items. Contact the site admin.';
  end if;
  if seller is null then
    insert into providers (type, name, phone, whatsapp, ward_id, area, status, consent_at)
    values ('seller', btrim(p->>'name'), phone_n,
            normalize_ke_phone(nullif(p->>'whatsapp', '')),
            (p->>'ward_id')::smallint, nullif(btrim(p->>'area'), ''), 'pending', now())
    returning id into seller;
  end if;

  insert into products (id, seller_id, category_id, ward_id, area, title, description,
                        price_kes, negotiable, condition, status, manage_token_hash, consent_at)
  values (
    new_id, seller,
    (p->>'category_id')::int,
    (p->>'ward_id')::smallint,
    nullif(btrim(p->>'area'), ''),
    btrim(p->>'title'),
    nullif(btrim(p->>'description'), ''),
    (p->>'price_kes')::int,
    coalesce((p->>'negotiable')::boolean, false),
    nullif(p->>'condition', ''),
    'pending',
    encode(sha256(convert_to(token, 'UTF8')), 'hex'),
    now()
  );

  for photo in select * from jsonb_array_elements_text(p->'photos') loop
    if left(photo, length(prefix)) <> prefix then
      raise exception 'Invalid photo path';
    end if;
    insert into product_photos (product_id, path, sort) values (new_id, photo, i);
    i := i + 1;
  end loop;

  return jsonb_build_object('id', new_id, 'token', token);
end $$;

revoke all on function public.submit_product(jsonb) from public;
grant execute on function public.submit_product(jsonb) to anon, authenticated;

-- ---------- Seller's private manage link ------------------------------
create or replace function public.manage_product(token text, action text default 'view')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x     products%rowtype;
  paths jsonb;
begin
  select * into x from products
  where manage_token_hash = encode(sha256(convert_to(coalesce(token, ''), 'UTF8')), 'hex');
  if not found then
    raise exception 'This link is not valid';
  end if;

  if action = 'sold' and x.status = 'active' then
    update products set status = 'sold' where id = x.id returning * into x;
  elsif action = 'available' and x.status = 'sold' then
    update products set status = 'active' where id = x.id returning * into x;
  elsif action = 'renew' and x.status in ('active', 'sold') then
    update products set expires_at = now() + interval '60 days' where id = x.id returning * into x;
  elsif action = 'delete' then
    -- Hand back the photo paths so the browser can delete the files too.
    select coalesce(jsonb_agg(path), '[]'::jsonb) into paths from product_photos where product_id = x.id;
    delete from products where id = x.id;
    return jsonb_build_object('deleted', true, 'photos', paths);
  elsif action <> 'view' then
    raise exception 'That change is not possible right now';
  end if;

  return jsonb_build_object(
    'id', x.id, 'title', x.title, 'price_kes', x.price_kes,
    'status', case when x.status in ('active', 'sold') and x.expires_at <= now() then 'expired'
                   else x.status::text end,
    'expires_at', x.expires_at);
end $$;

revoke all on function public.manage_product(text, text) from public;
grant execute on function public.manage_product(text, text) to anon, authenticated;

-- ---------- Cleaning up photos of removed items -------------------------
-- When a seller removes an item, the browser deletes its photos too. A file
-- under products/<id>/ may be deleted only once no item with that id exists
-- (pending, live, sold or hidden items are all protected). This also lets
-- the photos of a failed upload be tidied away.
create or replace function public.product_folder_orphaned(folder text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select folder ~ '^[0-9a-f-]{36}$'
     and not exists (select 1 from products where id = folder::uuid);
$$;
revoke all on function public.product_folder_orphaned(text) from public;
grant execute on function public.product_folder_orphaned(text) to anon, authenticated;

drop policy if exists "delete orphaned product photos" on storage.objects;
create policy "delete orphaned product photos" on storage.objects
  for delete to anon, authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'products'
    and public.product_folder_orphaned((storage.foldername(name))[2])
  );
-- Supabase looks a file up before deleting it, so the same files must be
-- visible to the delete request (photos are public anyway).
drop policy if exists "see orphaned product photos" on storage.objects;
create policy "see orphaned product photos" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = 'products'
    and public.product_folder_orphaned((storage.foldername(name))[2])
  );
