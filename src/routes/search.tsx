import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { BookmarkPlus, MapPin, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AdCard } from "@/components/AdCard";
import { PublicShell } from "@/components/PublicShell";
import { supabase } from "@/integrations/supabase/client";
import {
  ALGERIA_WILAYAS,
  DELIVERY_OPTIONS,
  getCommunesForWilaya,
  PAYMENT_OPTIONS,
} from "@/lib/algeria-locations";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import {
  fetchAds,
  fetchCategories,
  fetchFavoriteAdIds,
  fetchSubcategories,
  getLocalizedCategoryName,
  rankAdsForSearch,
} from "@/lib/marketplace";
import type { AdSearchFilters } from "@/lib/marketplace";
import { findMyWilaya } from "@/lib/near-me";
import {
  getSpecFields,
  matchesSpecFilters,
  specFieldLabel,
  specOptionLabel,
  specUnitLabel,
} from "@/lib/category-fields";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  sub: z.string().optional(),
  wilaya: z.string().optional(),
  commune: z.string().optional(),
  condition: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  negotiable: z.boolean().optional(),
  delivery: z.string().optional(),
  payment: z.string().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).optional(),
  specs: z.record(z.string(), z.string()).optional(),
});

  
function searchFiltersFrom(input: z.infer<typeof searchSchema>): AdSearchFilters {
  const filters: AdSearchFilters = {};
  if (input.q !== undefined) {filters.q = input.q;}
  if (input.category !== undefined) {filters.category = input.category;}
  if (input.sub !== undefined) {filters.subcategory = input.sub;}
  if (input.wilaya !== undefined) {filters.wilaya = input.wilaya;}
  if (input.commune !== undefined) {filters.commune = input.commune;}
  if (input.condition !== undefined) {filters.condition = input.condition;}
  if (input.minPrice !== undefined) {filters.minPrice = input.minPrice;}
  if (input.maxPrice !== undefined) {filters.maxPrice = input.maxPrice;}
  if (input.negotiable !== undefined) {filters.negotiable = input.negotiable;}
  if (input.delivery !== undefined) {filters.delivery = input.delivery;}
  if (input.payment !== undefined) {filters.payment = input.payment;}
  if (input.sort !== undefined) {filters.sort = input.sort;}
  return filters;
}

export const categoriesOptions = queryOptions({
  queryKey: ["categories"],
  queryFn: fetchCategories,
});
export const Route = createFileRoute("/search")({
  validateSearch: (input) => searchSchema.parse(input),
  loaderDeps: ({ search }) => ({ search }),
  head: () => ({
    meta: [
      { title: "Search Listings — MEGA Marketplace Algeria" },
      {
        name: "description",
        content:
          "Filter classified ads across Algeria's 69 Wilayas by category, commune, DZD price, condition, delivery, and payment options.",
      },
      { property: "og:title", content: "Search Listings — MEGA Marketplace" },
      { property: "og:description", content: "Find deals across all 69 Wilayas in DZD." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context, deps }) => {
    const filters = searchFiltersFrom(deps.search);
    void context.queryClient.query({ ...categoriesOptions, staleTime: "static" });
    return context.queryClient.query({
      ...queryOptions({ queryKey: ["ads", "search", filters], queryFn: () => fetchAds(filters) }),
      staleTime: "static",
    });
  },
  component: SearchPage,
});

function SearchPage(): React.JSX.Element {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { lang, t } = useI18n();
  const { userId } = useAuth();
  const [keyword, setKeyword] = useState(search.q ?? "");
  const [savingSearch, setSavingSearch] = useState(false);
  const [locating, setLocating] = useState(false);

  const filters: AdSearchFilters = {};
  if (search.q !== undefined) {
    filters.q = search.q;
  }
  if (search.category !== undefined) {
    filters.category = search.category;
  }
  if (search.sub !== undefined) {
    filters.subcategory = search.sub;
  }
  if (search.wilaya !== undefined) {
    filters.wilaya = search.wilaya;
  }
  if (search.commune !== undefined) {
    filters.commune = search.commune;
  }
  if (search.condition !== undefined) {
    filters.condition = search.condition;
  }
  if (search.minPrice !== undefined) {
    filters.minPrice = search.minPrice;
  }
  if (search.maxPrice !== undefined) {
    filters.maxPrice = search.maxPrice;
  }
  if (search.negotiable !== undefined) {
    filters.negotiable = search.negotiable;
  }
  if (search.delivery !== undefined) {
    filters.delivery = search.delivery;
  }
  if (search.payment !== undefined) {
    filters.payment = search.payment;
  }
  if (search.sort !== undefined) {
    filters.sort = search.sort;
  }

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });
  const selectedParent = categories.find((cat) => cat.slug === search.category);
  const { data: subcategories = [] } = useQuery({
    queryKey: ["subcategories", selectedParent?.id ?? ""],
    queryFn: () =>
      selectedParent === undefined ? Promise.resolve([]) : fetchSubcategories(selectedParent.id),
    enabled: selectedParent !== undefined,
  });
  const { data: ads = [], isLoading } = useQuery({
    queryKey: ["ads", "search", filters],
    queryFn: () => fetchAds(filters),
  });
  const { data: favoriteIds = [] } = useQuery({
    queryKey: ["favorite-ids", userId],
    queryFn: () => (userId === null ? Promise.resolve([]) : fetchFavoriteAdIds(userId)),
    enabled: userId !== null,
  });

  const communes = search.wilaya === undefined ? [] : getCommunesForWilaya(search.wilaya);
  const favSet = new Set(favoriteIds);
  const specFields = getSpecFields(search.sub, search.category);
  const specFilters = search.specs ?? {};
  const filteredAds = ads.filter((ad) =>
    matchesSpecFilters(ad.attributes, search.category, specFilters),
  );
  // Price and popularity sorts keep the database order. Other sorts put the best
  // keyword and category matches first.
  const visibleAds =
    search.sort === "price_asc" || search.sort === "price_desc" || search.sort === "popular"
      ? filteredAds
      : rankAdsForSearch(filteredAds, search.q ?? "", search.category);

  function updateSpec(key: string, value: string): void {
    const kept = Object.entries(specFilters).filter(
      ([entryKey, entryValue]) => entryKey !== key && entryValue !== "",
    );
    const next = Object.fromEntries(value === "" ? kept : [...kept, [key, value]]);
    updateFilter({ specs: Object.keys(next).length === 0 ? undefined : next });
  }

  function updateFilter(patch: Partial<z.infer<typeof searchSchema>>): void {
    void navigate({
      to: "/search",
      search: {
        ...search,
        ...patch,
      },
    });
  }

  async function handleNearMe(): Promise<void> {
    setLocating(true);
    try {
      const wilaya = await findMyWilaya();
      if (wilaya === null) {
        toast.error(t("nearMeError"));
        return;
      }
      updateFilter({ wilaya, commune: undefined });
    } catch {
      toast.error(t("nearMeError"));
    } finally {
      setLocating(false);
    }
  }

  async function handleSaveSearch(): Promise<void> {
    if (userId === null) {
      toast.info(t("loginToSaveSearches"));
      void navigate({ to: "/login" });
      return;
    }
    setSavingSearch(true);
    const labelParts = [search.q, search.category, search.wilaya].filter(
      (v): v is string => v !== undefined && v !== "",
    );
    const name = labelParts.length > 0 ? labelParts.join(" · ") : t("allAlgeriaListings");
    const { error } = await supabase.from("saved_searches").insert({
      user_id: userId,
      name,
      query: search.q ?? "",
      category_slug: search.category ?? "",
      wilaya: search.wilaya ?? "",
      commune: search.commune ?? "",
      min_price: search.minPrice ?? null,
      max_price: search.maxPrice ?? null,
      condition: search.condition ?? "",
    });
    setSavingSearch(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("searchSaved"));
  }

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <header className="mb-6">
          <p className="text-xs font-medium text-muted-foreground">
            {search.q ?? t("browseAllListings")}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {t("search")}
          </h1>
        </header>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-card mb-4 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: keyword.trim() === "" ? undefined : keyword.trim() });
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                }}
                placeholder={t("searchPlaceholder")}
                className="w-full h-11 ps-10 pe-4 rounded-xl bg-muted border border-border focus:bg-card focus:border-brand-pink outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold hover:opacity-95"
            >
              {t("search")}
            </button>
            <button
              type="button"
              disabled={savingSearch}
              onClick={() => void handleSaveSearch()}
              className="h-11 px-4 rounded-xl border border-border bg-card hover:bg-muted text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              <BookmarkPlus size={16} className="text-brand-pink" /> {t("saveSearch")}
            </button>
            <button
              type="button"
              disabled={locating}
              onClick={() => void handleNearMe()}
              className="h-11 px-4 rounded-xl border border-border bg-card hover:bg-muted text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <MapPin size={16} className="text-brand-pink" /> {t("nearMe")}
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-border">
            <select
              aria-label="Category"
              value={search.category ?? ""}
              onChange={(e) => {
                updateFilter({
                  category: e.target.value === "" ? undefined : e.target.value,
                  sub: undefined,
                });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              <option value="">{t("allCategories")}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {getLocalizedCategoryName(cat, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label={t("subcategoryLabel")}
              value={search.sub ?? ""}
              disabled={subcategories.length === 0}
              onChange={(e) => {
                updateFilter({ sub: e.target.value === "" ? undefined : e.target.value });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none disabled:opacity-50"
            >
              <option value="">{t("allSubcategories")}</option>
              {subcategories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {getLocalizedCategoryName(cat, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label="Wilaya"
              value={search.wilaya ?? ""}
              onChange={(e) => {
                updateFilter({
                  wilaya: e.target.value === "" ? undefined : e.target.value,
                  commune: undefined,
                });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              <option value="">{t("allWilayas")}</option>
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.name}>
                  {w.code} - {lang === "ar" ? w.nameAr : w.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Commune"
              value={search.commune ?? ""}
              disabled={communes.length === 0}
              onChange={(e) => {
                updateFilter({ commune: e.target.value === "" ? undefined : e.target.value });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none disabled:opacity-50"
            >
              <option value="">{t("allCommunes")}</option>
              {communes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Condition"
              value={search.condition ?? ""}
              onChange={(e) => {
                updateFilter({ condition: e.target.value === "" ? undefined : e.target.value });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              <option value="">{t("allConditions")}</option>
              <option value="NEW">{t("conditionNew")}</option>
              <option value="USED">{t("conditionUsed")}</option>
              <option value="REFURBISHED">{t("conditionRefurbished")}</option>
            </select>

            <input
              type="number"
              min={0}
              placeholder={t("minPrice")}
              value={search.minPrice ?? ""}
              onChange={(e) => {
                updateFilter({
                  minPrice: e.target.value === "" ? undefined : Number(e.target.value),
                });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            />

            <input
              type="number"
              min={0}
              placeholder={t("maxPrice")}
              value={search.maxPrice ?? ""}
              onChange={(e) => {
                updateFilter({
                  maxPrice: e.target.value === "" ? undefined : Number(e.target.value),
                });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            />

            <select
              aria-label="Delivery"
              value={search.delivery ?? ""}
              onChange={(e) => {
                updateFilter({ delivery: e.target.value === "" ? undefined : e.target.value });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              <option value="">{t("deliveryOptions")}</option>
              {DELIVERY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt[lang]}
                </option>
              ))}
            </select>

            <select
              aria-label="Payment"
              value={search.payment ?? ""}
              onChange={(e) => {
                updateFilter({ payment: e.target.value === "" ? undefined : e.target.value });
              }}
              className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              <option value="">{t("paymentOptions")}</option>
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt[lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={search.negotiable === true}
                onChange={(e) => {
                  updateFilter({ negotiable: e.target.checked ? true : undefined });
                }}
                className="rounded border-border"
              />
              {t("negotiable")}
            </label>

            <div className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-muted-foreground" />
              <select
                aria-label="Sort"
                value={search.sort ?? "newest"}
                onChange={(e) => {
                  const val = e.target.value;
                  if (
                    val === "newest" ||
                    val === "price_asc" ||
                    val === "price_desc" ||
                    val === "popular"
                  ) {
                    updateFilter({ sort: val });
                  }
                }}
                className="h-9 px-3 rounded-lg bg-muted border border-border text-xs font-medium outline-none"
              >
                <option value="newest">{t("sortNewest")}</option>
                <option value="price_asc">{t("sortPriceAsc")}</option>
                <option value="price_desc">{t("sortPriceDesc")}</option>
                <option value="popular">{t("sortPopular")}</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  setKeyword("");
                  void navigate({ to: "/search", search: {} });
                }}
                className="h-9 px-3 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1 hover:bg-muted"
              >
                <RotateCcw size={13} /> {t("resetFilters")}
              </button>
            </div>
          </div>
        </div>

        {specFields.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-4 shadow-card mb-4 space-y-3">
            <p className="text-xs font-bold">{t("detailsFilters")}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {specFields.map((field) => {
                const unit = specUnitLabel(field, lang);
                const label =
                  unit === undefined
                    ? specFieldLabel(field, lang)
                    : `${specFieldLabel(field, lang)} (${unit})`;
                if (field.type === "select") {
                  return (
                    <select
                      key={field.key}
                      aria-label={specFieldLabel(field, lang)}
                      value={specFilters[field.key] ?? ""}
                      onChange={(e) => {
                        updateSpec(field.key, e.target.value);
                      }}
                      className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
                    >
                      <option value="">{label}: {t("anyValue")}</option>
                      {(field.options ?? []).map((option) => (
                        <option key={option[0]} value={option[0]}>
                          {label}: {specOptionLabel(field, option[0], lang)}
                        </option>
                      ))}
                    </select>
                  );
                }
                return (
                  <input
                    key={field.key}
                    type={field.type === "number" ? "number" : "text"}
                    min={field.min}
                    placeholder={`${label} ≥`}
                    aria-label={specFieldLabel(field, lang)}
                    value={specFilters[field.key] ?? ""}
                    onChange={(e) => {
                      updateSpec(field.key, e.target.value);
                    }}
                    className="h-10 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
                  />
                );
              })}
            </div>
          </div>
        )}

        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-foreground">
            {t("resultsCount", { count: visibleAds.length })}
          </p>
          <span className="text-xs text-muted-foreground">
            {search.sort === "price_asc"
              ? t("sortPriceAsc")
              : search.sort === "price_desc"
                ? t("sortPriceDesc")
                : search.sort === "popular"
                  ? t("sortPopular")
                  : t("sortNewest")}
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : visibleAds.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-card">
            <p className="text-lg font-bold text-foreground">{t("noResults")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("noResultsHint")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 auto-rows-fr gap-3 sm:gap-4">
            {visibleAds.map((ad) => (
              <AdCard key={ad.id} ad={ad} initialFavorited={favSet.has(ad.id)} large />
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
