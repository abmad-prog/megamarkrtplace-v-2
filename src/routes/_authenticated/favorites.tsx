import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Heart, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdCard } from "@/components/AdCard";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fetchFavoriteAds } from "@/lib/marketplace";
import type { AdSearchFilters, AdWithRelations } from "@/lib/marketplace";

function favoritesOptions(userId: string) {
  return queryOptions({
    queryKey: ["favorites-full", userId],
    queryFn: (): Promise<Array<AdWithRelations>> => fetchFavoriteAds(userId),
    enabled: userId !== "",
  });
}

function savedSearchesOptions(userId: string) {
  return queryOptions({
    queryKey: ["saved-searches", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_searches")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error !== null) {
        throw new Error(error.message);
      }
      return data ?? [];
    },
    enabled: userId !== "",
  });
}

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [
      { title: "Favorites & Saved Searches — MEGA Marketplace" },
      {
        name: "description",
        content: "Access your saved listings and saved search filters on MEGA Marketplace.",
      },
      { property: "og:title", content: "Favorites & Saved Searches — MEGA Marketplace" },
      { property: "og:description", content: "Your saved ads and searches." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      return;
    }
    await context.queryClient.query({ ...favoritesOptions(data.user.id), staleTime: "static" });
    void context.queryClient.query({ ...savedSearchesOptions(data.user.id), staleTime: "static" });
  },
  component: FavoritesPage,
});

function FavoritesPage(): React.JSX.Element {
  const { userId } = useAuth();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"listings" | "searches">("listings");

  const {
    data: favAds = [],
    isLoading: favoritesLoading,
    isError: favoritesFailed,
    refetch: refetchFavorites,
  } = useQuery(favoritesOptions(userId ?? ""));

  const { data: savedSearches = [] } = useQuery(savedSearchesOptions(userId ?? ""));

  async function deleteSavedSearch(id: string): Promise<void> {
    const { error } = await supabase.from("saved_searches").delete().eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("savedSearchRemoved"));
    await queryClient.invalidateQueries({ queryKey: ["saved-searches"] });
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold">{t("favorites")}</h1>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("listings");
            }}
            className={
              tab === "listings"
                ? "px-4 py-2 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                : "px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-muted-foreground inline-flex items-center gap-1.5"
            }
          >
            <Heart size={14} /> {t("savedListings")} ({favAds.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("searches");
            }}
            className={
              tab === "searches"
                ? "px-4 py-2 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                : "px-4 py-2 rounded-full bg-card border border-border text-xs font-semibold text-muted-foreground inline-flex items-center gap-1.5"
            }
          >
            <Bookmark size={14} /> {t("savedSearches")} ({savedSearches.length})
          </button>
        </div>

        {tab === "listings" ? (
          favoritesLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-48 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : favoritesFailed ? (
            <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-3">
              <p className="font-bold">{t("favoritesError")}</p>
              <button
                type="button"
                onClick={() => {
                  void refetchFavorites();
                }}
                className="px-4 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-xs font-semibold"
              >
                {t("tryAgain")}
              </button>
            </div>
          ) : favAds.length === 0 ? (
            <div className="bg-card border border-border rounded-3xl p-10 text-center">
              <p className="font-bold">{t("noFavorites")}</p>
              <Link
                to="/search"
                search={{}}
                className="mt-3 inline-block text-sm font-semibold text-brand-pink hover:underline"
              >
                {t("browseListings")}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {favAds.map((ad) => (
                <AdCard
                  key={ad.id}
                  ad={ad}
                  initialFavorited
                  onFavoriteChange={() => {
                    void queryClient.invalidateQueries({ queryKey: ["favorites-full"] });
                  }}
                />
              ))}
            </div>
          )
        ) : savedSearches.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-10 text-center">
            <p className="font-bold">{t("noSavedSearches")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("noSavedSearchesHint")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {savedSearches.map((item) => {
              const searchParams: AdSearchFilters = {};
              if (item.query !== null && item.query !== "") {
                searchParams.q = item.query;
              }
              if (item.category_slug !== null && item.category_slug !== "") {
                searchParams.category = item.category_slug;
              }
              if (item.wilaya !== null && item.wilaya !== "") {
                searchParams.wilaya = item.wilaya;
              }
              if (item.commune !== null && item.commune !== "") {
                searchParams.commune = item.commune;
              }
              if (item.condition !== null && item.condition !== "") {
                searchParams.condition = item.condition;
              }
              if (item.min_price !== null) {
                searchParams.minPrice = item.min_price;
              }
              if (item.max_price !== null) {
                searchParams.maxPrice = item.max_price;
              }
              return (
                <div
                  key={item.id}
                  className="bg-card border border-border rounded-2xl p-4 shadow-card flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-bold text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {[item.wilaya, item.commune, item.category_slug, item.condition]
                        .filter((v) => v !== null && v !== "")
                        .join(" · ") || t("allFilters")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/search"
                      search={searchParams}
                      className="px-3.5 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Search size={13} /> {t("open")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void deleteSavedSearch(item.id)}
                      aria-label={t("deleteSavedSearch")}
                      className="p-2 rounded-xl border border-border text-status-error hover:bg-muted"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
