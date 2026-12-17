# Matungulu Skills

A free, open-source directory of fundis and skilled people in **Matungulu Sub-County**: welders, painters, carpenters, Wi-Fi installers, video editors and more, grouped by type of work (Handwork, Digital & Tech, Mechanical & Transport, Agriculture, Home & Personal, Education).

Nobody pays anything to search or to list. Everything runs on free tiers.

| Part | Tool | Cost |
|---|---|---|
| Website | Next.js | free, open source |
| Hosting | Vercel (Hobby) | free |
| Database, photo storage | Supabase | free tier |
| Code | GitHub | free |

## What Phase 1 includes

- Browse by domain and category, search by words (English and Kiswahili keywords), filter by ward
- Profile pages with **Call** and **WhatsApp** buttons
- **List my skill** form, no login needed. Optional work photos (up to 6), experience and certificates. Photos are shrunk in the browser to about 100–300 KB before upload.
- Optional sections that are left blank are **not shown at all** on the profile
- New listings stay **pending** until an admin approves them
- Verified and Certified badges, a "Report this listing" button
- Database tables for boda boda riders (Phase 2) and the marketplace (Phase 3) are already in the schema

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase keys the site runs in **demo mode** with sample listings, so you can look around straight away.

## Go live (all free)

### 1. Create the database

1. Sign up at [supabase.com](https://supabase.com) and create a new project (region: the closest to Kenya, e.g. Frankfurt or Cape Town if offered).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
3. New query again, paste [`supabase/seed.sql`](supabase/seed.sql), **Run**. This adds the wards, domains and categories.
   Then do the same with [`supabase/phase2-boda.sql`](supabase/phase2-boda.sql) (boda boda riders) and [`supabase/phase3-shop.sql`](supabase/phase3-shop.sql) (the soko / marketplace).
4. Go to **Project Settings → API** and copy the **Project URL** and the **anon / publishable key**.

### 2. Connect the site

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Restart `npm run dev`. The demo banner disappears and the site uses the real database.

> The anon key is meant to be public. Security comes from the row-level security rules in `schema.sql`: the public can only read approved listings and submit new pending ones. **Never** put the `service_role` / secret key in this project.

### 3. Put the code on GitHub

Create a public repository and push this folder. Set `repoUrl` in [`lib/site.ts`](lib/site.ts) to its link.

### 4. Host on Vercel

1. Sign up at [vercel.com](https://vercel.com) with your GitHub account, then **Add New → Project** and pick the repository.
2. Under **Environment Variables** add the same two values as in `.env.local`.
3. **Deploy**. You get a free address like `matungulu-skills.vercel.app`. Every push to GitHub redeploys automatically.

### 5. Keep the free database awake

Free Supabase projects pause after 7 days without visitors. The included GitHub Action ([`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml)) pings it daily. On GitHub go to **Settings → Secrets and variables → Actions** and add `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

## Running it day to day (admins)

Admins use the Supabase dashboard, no extra admin page needed yet:

- **Approve a listing:** Table Editor → `providers` → find rows with status `pending` → change `status` to `approved`.
- **Hide or remove:** set `status` to `hidden`.
- **Verified badge:** after a ward champion meets the person, set `verified` to true and fill `verified_by`.
- **Certified badge:** in `certifications`, look at the photo and set `admin_checked` to true.
- **Reports:** Table Editor → `reports`.

Ready-made queries for all of this are in [`supabase/admin-queries.sql`](supabase/admin-queries.sql).

Only invite trusted people as dashboard members. Anyone with dashboard access can see and change everything.

## Changing categories or wards

Edit [`lib/seed-data.json`](lib/seed-data.json), run `npm run seed:sql`, and run the new `supabase/seed.sql` in the SQL Editor. Or add rows directly in the Table Editor (`categories` table).

## Settings

Site name, admin WhatsApp number and GitHub link: [`lib/site.ts`](lib/site.ts).

## Free-tier limits to know

- Supabase: 500 MB database (hundreds of thousands of listings), 1 GB photos (about 5,000–10,000 compressed photos).
- Vercel Hobby: for non-commercial projects, which this is.
- Photos people start uploading but never submit stay in storage. Clean up `listings/` folders with no matching listing now and then.

## Roadmap

1. **Phase 1:** skills directory ✅
2. **Phase 2 (done):** boda boda riders with routes, stage, plate and in-person verification. Riders appear only after an admin has met them and set `verified = true`
3. **Phase 3 (done):** the soko, a free marketplace. Sellers post items with 1–4 photos and a price; buyers call or WhatsApp them, with no payments on the site. Items wait for admin approval, last 60 days, and sellers manage them (sold, renew, remove) with a private link instead of a login
4. **Phase 4:** Kiswahili interface, install as app (PWA), reviews, "I need a…" requests, logins so people edit their own listings

## Licence

MIT. Free to use, copy and improve.
