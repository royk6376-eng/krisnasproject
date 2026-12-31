import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

export const isSupabaseConfigured = Boolean(url.startsWith("http") && anonKey.length > 20);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://krisnasproject.omnexlab.site").replace(/\/$/, "");

export const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/** Absolute URL for files in /public (static export does not prefix public files itself). */
export function assetUrl(path: string): string {
  return `${SITE_URL}/${path.replace(/^\//, "")}`;
}
