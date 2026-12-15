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
