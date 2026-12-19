import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { AdWithRelations, PublicSellerProfile } from "@/lib/marketplace";

export interface SellerAccountInfo {
  account_type: string | null;
  display_name: string | null;
  avatar: string | null;
  bio: string | null;
  wilaya: string | null;
  commune: string | null;
  phone: string | null;
  whatsapp: string | null;
  delivery_options: Array<string> | null;
  payment_options: Array<string> | null;
  address: string | null;
  is_verified: boolean;
}

export interface SellerData {
  profile: PublicSellerProfile | null;
  ads: Array<AdWithRelations>;
  followers: number;
  account: SellerAccountInfo | null;
}

export const getPublicSeller = createServerFn({ method: "GET" })
  .validator((input: { id: string }) => z.object({ id: z.uuid() }).parse(input))
  .handler(async ({ data }): Promise<SellerData> => {
    const key: string | undefined =
      process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const url: string | undefined =
      process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
    if (key === undefined || url === undefined) {
      throw new Error("Seller data unavailable");
    }
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const [sellerResult, adsResult, followersResult] = await Promise.all([
      client
        .from("public_seller_profiles")
        .select(
          "id, name, avatar, is_verified, wilaya, commune, created_at, bio, phone, delivery_options, payment_options, account_type, onboarding_completed, email_verified, phone_verified",
        )
        .eq("id", data.id)
        .maybeSingle(),
      client
        .from("ads")
        .select("*, categories(id, name, name_fr, name_ar, slug, icon, parent_id)")
        .eq("user_id", data.id)
        .eq("status", "ACTIVE")
        .order("created_at", { ascending: false }),
      client
        .from("follows")
        .select("id", { count: "exact", head: true })
        .eq("following_id", data.id),
    ]);
    if (sellerResult.error !== null || adsResult.error !== null) {
      throw new Error("Seller data unavailable");
    }
    const profile = sellerResult.data;
    // The seller page uses the anon key. Table reads on accounts/agencies
    // fail for anon, so the account info comes from a SECURITY DEFINER RPC.
    const { data: accountRows } = await client.rpc("get_public_seller_account", {
      _owner_id: data.id,
    });
    const rawAccount = accountRows?.[0] ?? null;
    const account: SellerAccountInfo | null =
      rawAccount === null
        ? null
        : {
            account_type: rawAccount.account_type,
            display_name: rawAccount.display_name,
            avatar: rawAccount.avatar,
            bio: rawAccount.bio,
            wilaya: rawAccount.wilaya,
            commune: rawAccount.commune,
            phone: rawAccount.phone,
            whatsapp: rawAccount.whatsapp,
            delivery_options: rawAccount.delivery_options,
            payment_options: rawAccount.payment_options,
            address: rawAccount.address,
            is_verified: rawAccount.is_verified,
          };
    return {
      profile,
      ads: (adsResult.data ?? []).map((ad) =>
        Object.assign({}, ad, { profiles: profile, category_parent: null }),
      ),
      followers: followersResult.count ?? 0,
      account,
    };
  });
