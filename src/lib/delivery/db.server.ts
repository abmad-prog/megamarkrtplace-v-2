import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function isNewKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function serverFetch(key: string): typeof fetch {
  return (input, init) => {
    const request = new Request(input, init);
    const headers = new Headers(request.headers);
    if (isNewKey(key) && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(new Request(request, { headers }));
  };
}

/**
 * Service-role client with the generated database types.
 * @returns A service-role Supabase client.
 */
export function deliveryAdmin(): SupabaseClient<Database> {
  const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? process.env["SUPABASE_SECRET_KEY"];
  if (url === undefined || key === undefined) {
    throw new Error("Delivery service is not configured");
  }
  return createClient<Database>(url, key, {
    global: { fetch: serverFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Publishable client with the generated database types, used for public reads.
 * @returns An anon Supabase client.
 */
export function deliveryPublic(): SupabaseClient<Database> {
  const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url === undefined || key === undefined) {
    throw new Error("Delivery service is not configured");
  }
  return createClient<Database>(url, key, {
    global: { fetch: serverFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
