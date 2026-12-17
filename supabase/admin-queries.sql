-- Handy queries for admins. Paste into Supabase -> SQL Editor.

-- 1. Listings waiting for approval (newest first)
select p.id, p.created_at, p.name, p.business_name, p.phone, w.name as ward, p.area,
       string_agg(c.name, ', ') as skills, p.bio
from providers p
join wards w on w.id = p.ward_id
left join provider_categories pc on pc.provider_id = p.id
left join categories c on c.id = pc.category_id
where p.status = 'pending'
group by p.id, w.name
order by p.created_at desc;

-- 2. Approve one listing (paste its id)
-- update providers set status = 'approved' where id = 'PASTE-ID-HERE';

-- 3. Hide a listing (e.g. after a report, or the fundi asked to be removed)
-- update providers set status = 'hidden' where id = 'PASTE-ID-HERE';

-- 4. Mark someone as verified after a ward champion met them
-- update providers set verified = true, verified_by = 'Champion name', verified_at = now() where id = 'PASTE-ID-HERE';

-- 5. Mark a certificate as checked (gives the "Certified" badge)
-- update certifications set admin_checked = true where id = 'PASTE-CERT-ID-HERE';

-- 6. Open reports
select r.created_at, r.reason, r.details, p.name, p.phone, p.id as provider_id
from reports r join providers p on p.id = r.provider_id
where not r.resolved
order by r.created_at desc;

-- 7. Permanently delete a listing (when the person asks for their data to be erased).
-- Also delete their photos in Storage -> photos -> listings/<id>.
-- delete from providers where id = 'PASTE-ID-HERE';

-- ===================== Boda boda riders (Phase 2) =====================
-- A rider is shown on the site ONLY when status = 'approved' AND verified = true.

-- 8. Riders waiting (newest first), with their stage, plate and routes
select p.id, p.created_at, p.name, p.phone, w.name as ward, b.base_stage, b.plate,
       string_agg(r.from_place || ' -> ' || r.to_place || coalesce(' (KSh ' || r.fare_ksh || ')', ''), ', ' order by r.sort) as routes,
       p.status, p.verified
from providers p
join wards w on w.id = p.ward_id
join boda_info b on b.provider_id = p.id
left join boda_routes r on r.provider_id = p.id
where p.type = 'boda' and (p.status = 'pending' or not p.verified)
group by p.id, w.name, b.base_stage, b.plate
order by p.created_at desc;

-- 9. After meeting the rider at their stage (check national ID, bike, and that
--    the plate matches), approve AND verify in one go:
-- update providers set status = 'approved', verified = true, verified_by = 'Champion name', verified_at = now()
-- where id = 'PASTE-ID-HERE' and type = 'boda';

-- 10. Rider is off duty for a while / back on duty
-- update providers set available = false where id = 'PASTE-ID-HERE';

-- ===================== Soko / marketplace (Phase 3) =====================
-- An item is shown when status = 'active' (or the seller marked it 'sold')
-- and it has not expired (60 days, sellers can renew with their private link).

-- 11. Items waiting for approval, with seller contacts and photo paths
select x.id, x.created_at, x.title, x.price_kes, c.name as category, w.name as ward,
       s.name as seller, s.phone, x.description,
       (select string_agg(path, ', ' order by sort) from product_photos where product_id = x.id) as photos
from products x
join product_categories c on c.id = x.category_id
join wards w on w.id = x.ward_id
join providers s on s.id = x.seller_id
where x.status = 'pending'
order by x.created_at desc;
-- Photos: open Storage -> photos -> products/<id> to look at them.

-- 12. Approve an item (paste its id)
-- update products set status = 'active' where id = 'PASTE-ID-HERE';

-- 13. Hide an item (fake, illegal, reported)
-- update products set status = 'hidden' where id = 'PASTE-ID-HERE';

-- 14. Open reports about items
select r.created_at, r.reason, r.details, x.title, x.id as product_id, s.name, s.phone
from reports r join products x on x.id = r.product_id join providers s on s.id = x.seller_id
where not r.resolved order by r.created_at desc;

-- 15. Block a seller's number from posting (and hide their items)
-- update providers set status = 'hidden' where type = 'seller' and phone = '+2547XXXXXXXX';
-- update products set status = 'hidden' where seller_id = (select id from providers where type = 'seller' and phone = '+2547XXXXXXXX');
