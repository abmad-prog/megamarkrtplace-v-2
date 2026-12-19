import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables } from "@/integrations/supabase/types";
import type { Language } from "./i18n";
import { buildCategoryTree, categoryIdsForSlug, childrenOf, withChildCounts } from "./category-tree";

export type CategoryRow = Tables<"categories">;
export type AdRow = Tables<"ads">;
export type ProfileRow = Tables<"profiles">;
export type SavedSearchRow = Tables<"saved_searches">;
export type NotificationRow = Tables<"notifications">;
export type ReportRow = Tables<"reports">;
export type DeliveryCompanyRow = Tables<"delivery_companies">;
export type PlatformSettingsRow = Tables<"platform_settings">;
export interface PublicPlatformSettings {
  id: number;
  site_name: string;
  tagline_en: string;
  tagline_fr: string;
  tagline_ar: string;
  require_ad_approval: boolean;
  maintenance_mode: boolean;
  announcement_banner: string | null;
  max_images_per_ad: number;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  youtube_url: string | null;
  updated_at: string;
}
export type AdCondition = Enums<"ad_condition">;
export type AdStatus = Enums<"ad_status">;
export type ReportReason = Enums<"report_reason">;
export type ReportStatus = Enums<"report_status">;

export interface PublicSellerProfile {
  id: string | null;
  name: string | null;
  avatar: string | null;
  is_verified: boolean | null;
  wilaya: string | null;
  commune: string | null;
  created_at: string | null;
  bio: string | null;
  phone: string | null;
  delivery_options: Array<string> | null;
  payment_options: Array<string> | null;
  account_type: string | null;
  onboarding_completed: boolean | null;
  email_verified: boolean | null;
  phone_verified: boolean | null;
}

export type AdCategoryRef = Pick<
  CategoryRow,
  "id" | "name" | "name_fr" | "name_ar" | "slug" | "icon" | "parent_id"
>;

export interface AdWithRelations extends AdRow {
  categories: AdCategoryRef | null;
  /** Parent of the ad category, or null when the ad sits on a parent category. */
  category_parent: AdCategoryRef | null;
  profiles: PublicSellerProfile | null;
}

export interface CategoryWithCount extends CategoryRow {
  adCount: number;
}

/** A category with its subcategories, at any depth. */
export interface CategoryTreeNode extends CategoryWithCount {
  children: Array<CategoryTreeNode>;
}

export interface AdSearchFilters {
  q?: string;
  category?: string;
  /** Subcategory slug, inside the chosen parent category. */
  subcategory?: string;
  categories?: Array<string>;
  excludeId?: string;
  wilaya?: string;
  commune?: string;
  condition?: string;
  minPrice?: number;
  maxPrice?: number;
  negotiable?: boolean;
  delivery?: string;
  payment?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
}

export function getLocalizedCategoryName(
  cat: Pick<CategoryRow, "name" | "name_fr" | "name_ar">,
  lang: Language,
): string {
  if (lang === "ar") {
    return cat.name_ar;
  }
  if (lang === "fr") {
    return cat.name_fr;
  }
  return cat.name;
}

/**
 * Read the description of one category in the active language.
 * @param cat Category row, with or without a description.
 * @param lang Active language.
 * @returns The description, or an empty string when it is missing.
 */
export function getLocalizedCategoryDescription(
  cat: Pick<CategoryRow, "description" | "description_fr" | "description_en">,
  lang: Language,
): string {
  const value =
    lang === "ar" ? cat.description : lang === "fr" ? cat.description_fr : cat.description_en;
  return value ?? "";
}

export function getLocalizedDeliveryName(
  company: Pick<DeliveryCompanyRow, "name" | "name_fr" | "name_ar">,
  lang: Language,
): string {
  if (lang === "ar") {
    return company.name_ar;
  }
  if (lang === "fr") {
    return company.name_fr;
  }
  return company.name;
}

export async function fetchDeliveryCompanies(
  includeInactive = false,
): Promise<Array<DeliveryCompanyRow>> {
  let query = supabase
    .from("delivery_companies")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (!includeInactive) {
    query = query.eq("is_active", true);
  }
  const { data, error } = await query;
  if (error !== null) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchPlatformSettings(): Promise<PublicPlatformSettings | null> {
  const { data, error } = await supabase.rpc("get_public_platform_settings");
  if (error !== null) {
    throw new Error(error.message);
  }
  return data?.[0] ?? null;
}

export async function fetchPublicSellerProfiles(
  userIds: Array<string>,
): Promise<Map<string, PublicSellerProfile>> {
  const uniqueIds = Array.from(new Set(userIds.filter((uid) => uid !== "")));
  const map = new Map<string, PublicSellerProfile>();
  if (uniqueIds.length === 0) {
    return map;
  }
  const { data } = await supabase.rpc("get_public_seller_profiles", { _ids: uniqueIds });
  for (const row of data ?? []) {
    map.set(row.id, row);
  }
  return map;
}

async function fetchCategoryIndex(): Promise<Array<Pick<CategoryRow, "id" | "parent_id" | "slug">>> {
  const { data, error } = await supabase.from("categories").select("id, parent_id, slug");
  if (error !== null) {
    throw new Error(error.message);
  }
  return data ?? [];
}

/**
 * Every category with its own active ad count, parents and subcategories together.
 * Counts come from the database, so the payload is one row per category.
 * Hidden categories are left out, unless the caller is an admin who asks for them.
 * @param includeInactive Keep hidden categories, for the admin screens.
 * @returns All rows ordered by sort_order.
 */
export async function fetchAllCategories(
  includeInactive = false,
): Promise<Array<CategoryWithCount>> {
  const [catsRes, countsRes] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.rpc("get_active_ad_counts_by_category"),
  ]);

  if (catsRes.error !== null) {
    throw new Error(catsRes.error.message);
  }
  if (countsRes.error !== null) {
    throw new Error(countsRes.error.message);
  }

  const counts = new Map<string, number>();
  for (const row of countsRes.data ?? []) {
    counts.set(row.category_id, row.ad_count);
  }

  return (catsRes.data ?? [])
    .filter((cat) => includeInactive ||  cat.is_active)
    .map((cat) => Object.assign({}, cat, { adCount: counts.get(cat.id) ?? 0 }));
}

/**
 * Root categories only. The ad count of a parent includes its subcategories.
 * @returns Parent categories ordered by sort_order.
 */
export async function fetchCategories(): Promise<Array<CategoryWithCount>> {
  const all = await fetchAllCategories();
  const totals = withChildCounts(
    all,
    new Map(all.map((cat) => [cat.id, cat.adCount])),
  );
  return all
    .filter((cat) => cat.parent_id === null)
    .map((cat) => Object.assign({}, cat, { adCount: totals.get(cat.id) ?? cat.adCount }));
}

/**
 * Direct subcategories of one parent category.
 * @param parentId Id of the parent category.
 * @returns The subcategories with their ad counts.
 */
export async function fetchSubcategories(parentId: string): Promise<Array<CategoryWithCount>> {
  if (parentId === "") {
    return [];
  }
  return childrenOf(await fetchAllCategories(), parentId);
}

/**
 * The full tree, at any depth.
 * @returns Parent categories, each with its subcategories, ordered by sort_order.
 */
export async function fetchCategoryTree(): Promise<Array<CategoryTreeNode>> {
  return buildCategoryTree(await fetchAllCategories());
}

export async function fetchAds(filters: AdSearchFilters = {}): Promise<Array<AdWithRelations>> {
  let categoryIds: Array<string> = [];
  // A chosen subcategory limits the results to that subcategory. A chosen
  // parent category also brings the ads of all its subcategories.
  if (filters.subcategory !== undefined && filters.subcategory !== "") {
    categoryIds = categoryIdsForSlug(await fetchCategoryIndex(), filters.subcategory);
    if (categoryIds.length === 0) {
      return [];
    }
  } else if (filters.category !== undefined && filters.category !== "") {
    categoryIds = categoryIdsForSlug(await fetchCategoryIndex(), filters.category);
    if (categoryIds.length === 0) {
      return [];
    }
  } else if (filters.categories !== undefined && filters.categories.length > 0) {
    const index = await fetchCategoryIndex();
    for (const slug of filters.categories) {
      for (const id of categoryIdsForSlug(index, slug)) {
        if (!categoryIds.includes(id)) {
          categoryIds.push(id);
        }
      }
    }
    if (categoryIds.length === 0) {
      return [];
    }
  }

  let query = supabase
    .from("ads")
    .select("*, categories(id, name, name_fr, name_ar, slug, icon, parent_id)")
    .eq("status", "ACTIVE");

  const onlyCategoryId = categoryIds.length === 1 ? categoryIds[0] : undefined;
  if (onlyCategoryId !== undefined) {
    query = query.eq("category_id", onlyCategoryId);
  } else if (categoryIds.length > 1) {
    query = query.in("category_id", categoryIds);
  }

  if (filters.excludeId !== undefined && filters.excludeId !== "") {
    query = query.neq("id", filters.excludeId);
  }

  if (filters.q !== undefined && filters.q.trim() !== "") {
    // Commas and parentheses are PostgREST operator syntax and would break or().
    const term = filters.q.trim().replaceAll(/[(),]/gu, " ").replaceAll(/\s+/gu, " ").trim();
    if (term !== "") {
      query = query.or(
        `title.ilike.%${term}%,description.ilike.%${term}%,wilaya.ilike.%${term}%,commune.ilike.%${term}%`,
      );
    }
  }
  if (filters.wilaya !== undefined && filters.wilaya !== "") {
    query = query.eq("wilaya", filters.wilaya);
  }
  if (filters.commune !== undefined && filters.commune !== "") {
    query = query.eq("commune", filters.commune);
  }
  if (
    filters.condition === "NEW" ||
    filters.condition === "USED" ||
    filters.condition === "REFURBISHED"
  ) {
    query = query.eq("condition", filters.condition);
  }
  if (filters.minPrice !== undefined && Number.isFinite(filters.minPrice)) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
    query = query.lte("price", filters.maxPrice);
  }
  if (filters.negotiable === true) {
    query = query.eq("negotiable", true);
  }
  if (filters.delivery !== undefined && filters.delivery !== "") {
    query = query.contains("delivery_options", [filters.delivery]);
  }
  if (filters.payment !== undefined && filters.payment !== "") {
    query = query.contains("payment_options", [filters.payment]);
  }

  if (filters.sort === "price_asc") {
    query = query.order("price", { ascending: true });
  } else if (filters.sort === "price_desc") {
    query = query.order("price", { ascending: false });
  } else if (filters.sort === "popular") {
    query = query.order("views", { ascending: false });
  } else {
    query = query
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
  }

  const { data, error } = await query.limit(60);
  if (error !== null) {
    throw new Error(error.message);
  }

  const rawRows = data ?? [];
  const sellerMap = await fetchPublicSellerProfiles(rawRows.map((r) => r.user_id));
  const rows: Array<AdWithRelations> = rawRows.map((row) =>
    Object.assign({}, row, { profiles: sellerMap.get(row.user_id) ?? null, category_parent: null }),
  );
  return rows;
}

export interface OnboardingProfile {
  account_type: string | null;
  onboarding_completed: boolean;
  favorite_categories: Array<string>;
}

export async function fetchOnboardingProfile(userId: string): Promise<OnboardingProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("account_type, onboarding_completed, favorite_categories")
    .eq("id", userId)
    .maybeSingle();
  if (error !== null) {
    throw new Error(error.message);
  }
  if (data === null) {
    return null;
  }
  return {
    account_type: data.account_type,
    onboarding_completed: data.onboarding_completed,
    favorite_categories: data.favorite_categories,
  };
}

export async function saveOnboarding(
  userId: string,
  accountType: "individual",
  favoriteCategories: Array<string>,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({
      account_type: "individual",
      favorite_categories: favoriteCategories,
      onboarding_completed: true,
    })
    .eq("id", userId);
  if (error !== null) {
    throw new Error(error.message);
  }
}

export async function createAccount(
  userId: string,
  accountType: "individual",
  displayName: string,
): Promise<string> {
  const { data, error } = await supabase
    .from("accounts")
    .insert({
      owner_user_id: userId,
      account_type: "individual",
      display_name: displayName,
    })
    .select("id")
    .single();
  if (error !== null) {
    throw new Error(error.message);
  }
  const accountId = data.id;

  const { error: memberError } = await supabase
    .from("account_members")
    .insert({ account_id: accountId, user_id: userId, role: "owner" });
  if (memberError !== null) {
    throw new Error(memberError.message);
  }

  if (accountType === "individual") {
    const { error: extError } = await supabase
      .from("individual_accounts")
      .insert({ account_id: accountId });
    if (extError !== null) {
      throw new Error(extError.message);
    }
  }

  return accountId;
}

function normalizeSearchText(value: string): string {
  return value.trim().toLowerCase();
}

// Puts the ads that fit the user's keywords and chosen category first.
// The order from the database stays as the tie-breaker.
export function rankAdsForSearch(
  ads: Array<AdWithRelations>,
  query: string,
  categorySlug: string | undefined,
): Array<AdWithRelations> {
  const term = normalizeSearchText(query);
  if (term === "" && (categorySlug === undefined || categorySlug === "")) {
    return ads;
  }
  const scored = ads.map((ad, index) => {
    let score = 0;
    if (categorySlug !== undefined && categorySlug !== "" && ad.categories?.slug === categorySlug) {
      score += 2;
    }
    if (term !== "") {
      const title = normalizeSearchText(ad.title);
      const body = normalizeSearchText(`${ad.description} ${ad.wilaya} ${ad.commune}`);
      if (title.includes(term)) {
        score += 4;
      } else if (title.split(/\s+/u).some((word) => word.startsWith(term))) {
        score += 3;
      } else if (body.includes(term)) {
        score += 1;
      }
    }
    return { ad, index, score };
  });
  scored.sort((a, b) => (b.score - a.score === 0 ? a.index - b.index : b.score - a.score));
  return scored.map((item) => item.ad);
}

// Similar ads: same category and city first, then a wider fallback.
// The current ad is always left out and no ad appears twice.
export async function fetchSimilarAds(ad: AdWithRelations): Promise<Array<AdWithRelations>> {
  const slug = ad.categories?.slug;
  const tiers: Array<AdSearchFilters> = [];
  const cityFilters: AdSearchFilters = { wilaya: ad.wilaya, excludeId: ad.id };
  const categoryFilters: AdSearchFilters = { excludeId: ad.id };
  if (slug !== undefined) {
    cityFilters.category = slug;
    categoryFilters.category = slug;
  }
  if (ad.wilaya !== "") {
    tiers.push(cityFilters);
  }
  // Same city, any category, keeps the section useful when the category is quiet.
  if (ad.wilaya !== "") {
    tiers.push({ wilaya: ad.wilaya, excludeId: ad.id });
  }
  if (slug !== undefined) {
    tiers.push(categoryFilters);
  }
  tiers.push({ excludeId: ad.id });

  const result: Array<AdWithRelations> = [];
  const seen = new Set<string>([ad.id]);
  const batches = await Promise.all(tiers.map((filters) => fetchAds(filters)));
  for (const batch of batches) {
    if (result.length >= 4) {
      break;
    }
    for (const item of batch) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      result.push(item);
      if (result.length >= 4) {
        break;
      }
    }
  }
  return result;
}

export async function fetchAdById(id: string): Promise<AdWithRelations | null> {
  const { data, error } = await supabase
    .from("ads")
    .select("*, categories(id, name, name_fr, name_ar, slug, icon, parent_id)")
    .eq("id", id)
    .maybeSingle();

  if (error !== null) {
    throw new Error(error.message);
  }
  if (data === null) {
    return null;
  }
  const sellerMap = await fetchPublicSellerProfiles([data.user_id]);

  // One extra read gives the breadcrumb its parent category.
  let categoryParent: AdCategoryRef | null = null;
  const parentId = data.categories?.parent_id ?? null;
  if (parentId !== null) {
    const parentRes = await supabase
      .from("categories")
      .select("id, name, name_fr, name_ar, slug, icon, parent_id")
      .eq("id", parentId)
      .maybeSingle();
    categoryParent = parentRes.data ?? null;
  }

  return {
    ...data,
    profiles: sellerMap.get(data.user_id) ?? null,
    category_parent: categoryParent,
  };
}

export async function uploadMarketplaceFile(
  userId: string,
  file: File,
  folder: string,
): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const safeExt = ext.replaceAll(/[^a-zA-Z0-9]/gu, "").slice(0, 8) || "jpg";
  const path = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error } = await supabase.storage.from("marketplace-media").upload(path, file, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });
  if (error !== null) {
    throw new Error(error.message);
  }

  return `/api/public/media?path=${encodeURIComponent(path)}`;
}

export async function uploadPrivateChatFile(userId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const safeExt = ext.replaceAll(/[^a-zA-Z0-9]/gu, "").slice(0, 8) || "jpg";
  const path = `${userId}/chat/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error } = await supabase.storage.from("marketplace-media").upload(path, file, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });
  if (error !== null) {
    throw new Error(error.message);
  }

  return path;
}

export async function fetchFavoriteAdIds(userId: string): Promise<Array<string>> {
  const { data, error } = await supabase.from("favorites").select("ad_id").eq("user_id", userId);
  if (error !== null) {
    throw new Error(error.message);
  }
  return (data ?? []).map((f) => f.ad_id);
}

export async function fetchFavoriteAds(userId: string): Promise<Array<AdWithRelations>> {
  const { data: rows, error } = await supabase
    .from("favorites")
    .select("ad_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error !== null) {
    throw new Error(error.message);
  }
  const ids = (rows ?? []).map((row) => row.ad_id);
  if (ids.length === 0) {
    return [];
  }
  const { data: ads, error: adsError } = await supabase
    .from("ads")
    .select("*, categories(id, name, name_fr, name_ar, slug, icon, parent_id)")
    .in("id", ids);
  if (adsError !== null) {
    throw new Error(adsError.message);
  }
  const sellerMap = await fetchPublicSellerProfiles((ads ?? []).map((ad) => ad.user_id));
  const byId = new Map<string, AdWithRelations>();
  for (const ad of ads ?? []) {
    byId.set(
      ad.id,
      Object.assign({}, ad, {
        profiles: sellerMap.get(ad.user_id) ?? null,
        category_parent: null,
      }),
    );
  }
  const ordered: Array<AdWithRelations> = [];
  for (const id of ids) {
    const found = byId.get(id);
    if (found !== undefined) {
      ordered.push(found);
    }
  }
  return ordered;
}

export async function fetchIsFollowing(followerId: string, sellerId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_id", followerId)
    .eq("following_id", sellerId)
    .maybeSingle();
  if (error !== null) {
    throw new Error(error.message);
  }
  return data !== null;
}

export async function toggleFollow(
  followerId: string,
  sellerId: string,
  currentlyFollowing: boolean,
): Promise<boolean> {
  if (currentlyFollowing) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", followerId)
      .eq("following_id", sellerId);
    if (error !== null) {
      throw new Error(error.message);
    }
    return false;
  }
  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: followerId, following_id: sellerId });
  if (error !== null) {
    throw new Error(error.message);
  }
  return true;
}

export async function toggleFavoriteAd(
  userId: string,
  adId: string,
  currentlyFavorited: boolean,
): Promise<boolean> {
  if (currentlyFavorited) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("ad_id", adId);
    if (error !== null) {
      throw new Error(error.message);
    }
    return false;
  }
  const { error } = await supabase.from("favorites").insert({ user_id: userId, ad_id: adId });
  if (error !== null) {
    throw new Error(error.message);
  }
  return true;
}
