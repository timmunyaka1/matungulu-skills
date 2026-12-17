// All reads go through here. With Supabase keys set it reads the live database;
// without them it serves the sample data from demo.ts and seed-data.json.
import "server-only";
import seed from "./seed-data.json";
import { demoProviders } from "./demo";
import { demoRiders } from "./demo-boda";
import { demoProductCategories, demoProducts } from "./demo-shop";
import { isDemo, photoUrl, supabase } from "./supabase";
import type { BodaRider, Category, Lookups, Product, ProductCategory, ProviderCard, ProviderDetail, SearchFilters, ShopFilters } from "./types";

const demoLookups: Lookups = {
  wards: seed.wards,
  domains: seed.domains,
  categories: seed.categories.map((c, i) => ({
    id: i + 1,
    domain_id: seed.domains.find((d) => d.slug === c.domain)!.id,
    slug: c.slug,
    name: c.name,
    name_sw: c.name_sw,
    keywords: c.keywords,
  })),
};

export async function getLookups(): Promise<Lookups> {
  if (isDemo) return demoLookups;
  const db = supabase();
  const [wards, domains, categories] = await Promise.all([
    db.from("wards").select("id, slug, name").order("id"),
    db.from("domains").select("id, slug, name, name_sw, icon").order("sort"),
    db.from("categories").select("id, domain_id, slug, name, name_sw, keywords").order("sort"),
  ]);
  const err = wards.error ?? domains.error ?? categories.error;
  if (err) throw new Error(err.message);
  return { wards: wards.data!, domains: domains.data!, categories: categories.data! };
}

function demoDetail(p: (typeof demoProviders)[number], lk: Lookups): ProviderDetail {
  const cats = p.category_slugs.map((s) => lk.categories.find((c) => c.slug === s)!);
  const { category_slugs: _omit, ...rest } = p;
  return {
    ...rest,
    ward_name: lk.wards.find((w) => w.id === p.ward_id)!.name,
    category_ids: cats.map((c) => c.id),
    category_names: cats.map((c) => c.name),
    cover_url: p.photos[0]?.url ?? null,
    certified: p.certifications.some((c) => c.admin_checked),
  };
}

function demoSearchText(p: ProviderDetail, cats: Category[]) {
  return [p.name, p.business_name, p.area, p.bio, p.ward_name, ...cats.map((c) => `${c.name} ${c.name_sw} ${c.keywords}`)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/** Escape characters that have meaning in a PostgREST ilike filter. */
function likeSafe(s: string) {
  return s.replace(/[%_,()\\]/g, " ").trim();
}

export async function searchProviders(f: SearchFilters, limit = 60): Promise<ProviderCard[]> {
  const lk = await getLookups();
  const domain = f.domain ? lk.domains.find((d) => d.slug === f.domain) : undefined;
  const category = f.category ? lk.categories.find((c) => c.slug === f.category) : undefined;
  const ward = f.ward ? lk.wards.find((w) => w.slug === f.ward) : undefined;
  const words = (f.q ?? "").toLowerCase().split(/\s+/).map(likeSafe).filter(Boolean).slice(0, 5);

  if (isDemo) {
    return demoProviders
      .map((p) => demoDetail(p, lk))
      .filter((p) => {
        const cats = lk.categories.filter((c) => p.category_ids.includes(c.id));
        const text = demoSearchText(p, cats);
        return (
          (!domain || cats.some((c) => c.domain_id === domain.id)) &&
          (!category || p.category_ids.includes(category.id)) &&
          (!ward || p.ward_id === ward.id) &&
          words.every((w) => text.includes(w))
        );
      })
      .sort(rank)
      .slice(0, limit);
  }

  let query = supabase()
    .from("provider_cards")
    .select(
      "id, name, business_name, ward_id, ward_name, area, bio, years_experience, available, verified, certified, category_ids, category_names, cover_path, created_at",
    )
    .limit(limit);
  if (domain) query = query.contains("domain_ids", [domain.id]);
  if (category) query = query.contains("category_ids", [category.id]);
  if (ward) query = query.eq("ward_id", ward.id);
  for (const w of words) query = query.ilike("search_text", `%${w}%`);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data.map(({ cover_path, created_at: _c, ...r }) => ({ ...r, cover_url: photoUrl(cover_path) })).sort(rank);
}

/** Available first, then verified, then certified. */
function rank(a: ProviderCard, b: ProviderCard) {
  const score = (p: ProviderCard) => (p.available ? 4 : 0) + (p.verified ? 2 : 0) + (p.certified ? 1 : 0);
  return score(b) - score(a);
}

export async function getProvider(id: string): Promise<ProviderDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const lk = await getLookups();

  if (isDemo) {
    const p = demoProviders.find((x) => x.id === id);
    return p ? demoDetail(p, lk) : null;
  }

  const db = supabase();
  const [card, contact, photos, certs] = await Promise.all([
    db.from("provider_cards").select("*").eq("id", id).maybeSingle(),
    db.from("providers").select("phone, whatsapp, experience_text").eq("id", id).maybeSingle(),
    db.from("portfolio_photos").select("path, caption").eq("provider_id", id).order("sort"),
    db.from("certifications").select("name, issuer, year, photo_path, admin_checked").eq("provider_id", id),
  ]);
  const err = card.error ?? contact.error ?? photos.error ?? certs.error;
  if (err) throw new Error(err.message);
  if (!card.data || !contact.data) return null;

  const c = card.data;
  return {
    id: c.id,
    name: c.name,
    business_name: c.business_name,
    ward_id: c.ward_id,
    ward_name: c.ward_name,
    area: c.area,
    bio: c.bio,
    years_experience: c.years_experience,
    available: c.available,
    verified: c.verified,
    certified: c.certified,
    category_ids: c.category_ids,
    category_names: c.category_names,
    cover_url: photoUrl(c.cover_path),
    phone: contact.data.phone,
    whatsapp: contact.data.whatsapp,
    experience_text: contact.data.experience_text,
    photos: photos.data!.map((p) => ({ url: photoUrl(p.path)!, caption: p.caption })),
    certifications: certs.data!.map((x) => ({
      name: x.name,
      issuer: x.issuer,
      year: x.year,
      photo_url: photoUrl(x.photo_path),
      admin_checked: x.admin_checked,
    })),
  };
}

/* ---------- Phase 2: boda boda ---------- */

const BODA_COLUMNS =
  "id, name, phone, whatsapp, ward_id, ward_name, area, bio, available, verified, base_stage, hours, services, plate, passenger_helmet, routes";

/** Riders whose stage, area or routes match every word, e.g. "tala kangundo". */
export async function searchBoda(f: { q?: string; ward?: string }, limit = 60): Promise<BodaRider[]> {
  const lk = await getLookups();
  const ward = f.ward ? lk.wards.find((w) => w.slug === f.ward) : undefined;
  const words = (f.q ?? "").toLowerCase().split(/\s+/).map(likeSafe).filter(Boolean).slice(0, 5);
  const byAvailability = (a: BodaRider, b: BodaRider) => Number(b.available) - Number(a.available);

  if (isDemo) {
    return demoRiders
      .map((r) => ({ ...r, ward_name: lk.wards.find((w) => w.id === r.ward_id)!.name }))
      .filter((r) => {
        const text = [r.name, r.area, r.ward_name, r.base_stage, ...r.routes.map((x) => `${x.from} ${x.to}`)].join(" ").toLowerCase();
        return (!ward || r.ward_id === ward.id) && words.every((w) => text.includes(w));
      })
      .sort(byAvailability)
      .slice(0, limit);
  }

  let query = supabase().from("boda_cards").select(BODA_COLUMNS).limit(limit);
  if (ward) query = query.eq("ward_id", ward.id);
  for (const w of words) query = query.ilike("search_text", `%${w}%`);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as BodaRider[]).sort(byAvailability);
}

export async function getBoda(id: string): Promise<BodaRider | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (isDemo) {
    const lk = await getLookups();
    const r = demoRiders.find((x) => x.id === id);
    return r ? { ...r, ward_name: lk.wards.find((w) => w.id === r.ward_id)!.name } : null;
  }
  const { data, error } = await supabase().from("boda_cards").select(BODA_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as BodaRider | null) ?? null;
}

/* ---------- Phase 3: marketplace ---------- */

export async function getProductCategories(): Promise<ProductCategory[]> {
  if (isDemo) return demoProductCategories;
  const { data, error } = await supabase().from("product_categories").select("id, slug, name, name_sw").order("sort");
  if (error) throw new Error(error.message);
  return data;
}

const PRODUCT_COLUMNS =
  "id, seller_id, title, description, price_kes, negotiable, condition, status, area, category_slug, category_name, ward_slug, ward_name, seller_name, seller_phone, seller_whatsapp, photo_paths, created_at";

type ProductRow = Omit<Product, "photos"> & { photo_paths: string[] };
const toProduct = ({ photo_paths, ...r }: ProductRow): Product => ({ ...r, photos: photo_paths.map((p) => photoUrl(p)!) });

/** Items for sale first, sold ones after; newest first within each. */
const bySoldLast = (a: Product, b: Product) => Number(a.status === "sold") - Number(b.status === "sold");

export async function searchProducts(f: ShopFilters, limit = 60): Promise<Product[]> {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).map(likeSafe).filter(Boolean).slice(0, 5);

  if (isDemo) {
    return demoProducts
      .filter((x) => {
        const text = [x.title, x.description, x.area, x.category_name, x.ward_name].join(" ").toLowerCase();
        return (!f.category || x.category_slug === f.category) && (!f.ward || x.ward_slug === f.ward) && words.every((w) => text.includes(w));
      })
      .sort(bySoldLast)
      .slice(0, limit);
  }

  let query = supabase().from("product_cards").select(PRODUCT_COLUMNS).limit(limit);
  if (f.category) query = query.eq("category_slug", f.category);
  if (f.ward) query = query.eq("ward_slug", f.ward);
  for (const w of words) query = query.ilike("search_text", `%${w}%`);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as ProductRow[]).map(toProduct).sort(bySoldLast);
}

export async function getProduct(id: string): Promise<Product | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (isDemo) return demoProducts.find((x) => x.id === id) ?? null;
  const { data, error } = await supabase().from("product_cards").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toProduct(data as ProductRow) : null;
}
