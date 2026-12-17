export type Ward = { id: number; slug: string; name: string };
export type Domain = { id: number; slug: string; name: string; name_sw: string | null; icon: string | null };
export type Category = {
  id: number;
  domain_id: number;
  slug: string;
  name: string;
  name_sw: string | null;
  keywords: string;
};

export type Lookups = { wards: Ward[]; domains: Domain[]; categories: Category[] };

/** What a search result card needs. */
export type ProviderCard = {
  id: string;
  name: string;
  business_name: string | null;
  ward_id: number;
  ward_name: string;
  area: string | null;
  bio: string | null;
  years_experience: number | null;
  available: boolean;
  verified: boolean;
  certified: boolean;
  category_ids: number[];
  category_names: string[];
  cover_url: string | null;
};

export type PortfolioPhoto = { url: string; caption: string | null };
export type Certification = {
  name: string;
  issuer: string | null;
  year: number | null;
  photo_url: string | null;
  admin_checked: boolean;
};

/** Full profile. Optional parts are null / empty when the fundi left them blank. */
export type ProviderDetail = ProviderCard & {
  phone: string;
  whatsapp: string | null;
  experience_text: string | null;
  photos: PortfolioPhoto[];
  certifications: Certification[];
};

export type SearchFilters = {
  q?: string;
  domain?: string; // slug
  category?: string; // slug
  ward?: string; // slug
};

/* ---------- Phase 2: boda boda ---------- */
export type BodaService = "passengers" | "parcels" | "errands";
export type BodaHours = "day" | "night" | "both";
export type BodaRoute = { from: string; to: string; fare: number | null };

/** A rider as shown publicly. Only approved AND verified-in-person riders exist here. */
export type BodaRider = {
  id: string;
  name: string;
  phone: string;
  whatsapp: string | null;
  ward_id: number;
  ward_name: string;
  area: string | null;
  bio: string | null;
  available: boolean;
  verified: boolean;
  base_stage: string;
  hours: BodaHours | null;
  services: BodaService[];
  plate: string;
  passenger_helmet: boolean;
  routes: BodaRoute[];
};

/* ---------- Phase 3: marketplace ---------- */
export type ProductCategory = { id: number; slug: string; name: string; name_sw: string | null };

/** A live (active or sold, not expired) item as buyers see it. */
export type Product = {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price_kes: number;
  negotiable: boolean;
  condition: "new" | "used" | null;
  status: "active" | "sold";
  area: string | null;
  category_slug: string;
  category_name: string;
  ward_slug: string;
  ward_name: string;
  seller_name: string;
  seller_phone: string;
  seller_whatsapp: string | null;
  photos: string[];
  created_at: string;
};

export type ShopFilters = { q?: string; category?: string; ward?: string };
