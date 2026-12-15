import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** No Supabase keys set -> the site runs on built-in sample data. */
export const isDemo = !url || !key;

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (isDemo) throw new Error("Supabase is not configured (demo mode)");
  // Phase 1 has no logins, so no session handling is needed.
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}

export const PHOTO_BUCKET = "photos";

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `${url}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}
