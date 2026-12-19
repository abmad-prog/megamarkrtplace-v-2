import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { ArrowRight, Plus } from "lucide-react";
import { AdCard } from "@/components/AdCard";
import { HeroCarousel } from "@/components/HeroCarousel";
import { PublicShell } from "@/components/PublicShell";
import { Sidebar, useSidebarCollapsed } from "@/components/Sidebar";

import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fetchAds, fetchFavoriteAdIds } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

export const homeAdsOptions = queryOptions({
  queryKey: ["ads", "home"],
  queryFn: () => fetchAds({ sort: "newest" }),
});
import type { AdWithRelations } from "@/lib/marketplace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MEGA Marketplace — Buy, Sell & Connect Across Algeria's 69 Wilayas" },
      {
        name: "description",
        content:
          "Discover cars, real estate, phones, electronics, fashion, and jobs across all 69 Algerian Wilayas in DZD (DA). Post free ads and connect via chat, phone, or WhatsApp.",
      },
      { property: "og:title", content: "MEGA Marketplace — Algeria's 69 Wilayas Classifieds" },
      {
        property: "og:description",
        content:
          "Buy and sell locally in DZD with Cash on Delivery, BaridiMob, and instant WhatsApp/chat.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...homeAdsOptions, staleTime: "static" }),
  component: HomePage,
});

/** Ads shown in each home section. */
const HOME_SECTION_AD_COUNT = 5;

type SectionSearch = {
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
  category?: string;
};

/**
 * Section title, with an optional icon, and a link to the full list.
 * @param {{ title: string; icon?: React.ReactNode; search: SectionSearch }} props Section header props.
 * @returns The section header.
 */
function SectionHeading({
  title,
  icon,
  search,
}: {
  title: string;
  icon?: React.ReactNode;
  search: SectionSearch;
}): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className="mb-4 flex items-end justify-between">
      <h2 className="inline-flex items-center gap-2 text-xl font-semibold text-foreground md:text-2xl">
        {icon}
        {title}
      </h2>
      <Link
        to="/search"
        search={search}
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink hover:underline"
      >
        {t("viewAll")} <ArrowRight size={16} className="rtl:rotate-180" />
      </Link>
    </div>
  );
}

function AdGrid({
  ads,
  favSet,
  collapsed,
}: {
  ads: Array<AdWithRelations>;
  favSet: Set<string>;
  collapsed: boolean;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2.5 transition-all duration-300 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4",
        collapsed ? "xl:grid-cols-5" : "xl:grid-cols-4",
      )}
    >
      {ads.map((ad) => (
        <AdCard key={ad.id} ad={ad} initialFavorited={favSet.has(ad.id)} />
      ))}
    </div>
  );
}

function HomePage(): React.JSX.Element {
  const { t } = useI18n();
  const { userId, profile } = useAuth();
  const { collapsed: storedCollapsed } = useSidebarCollapsed();
  const collapsed = storedCollapsed && userId !== null;
  const favoriteCategories = profile?.favorite_categories ?? [];

  const { data: ads = [], isLoading: loadingAds } = useQuery(homeAdsOptions);

  const { data: favoriteIds = [] } = useQuery({
    queryKey: ["favorite-ids", userId],
    queryFn: () => (userId === null ? Promise.resolve([]) : fetchFavoriteAdIds(userId)),
    enabled: userId !== null,
  });

  // Behavioural picks: the user's favorite categories first, then popular ads.
  const { data: pickedAds = [] } = useQuery({
    queryKey: ["ads", "picked", favoriteCategories, userId],
    queryFn: () =>
      fetchAds(
        favoriteCategories.length > 0 ? { categories: favoriteCategories } : { sort: "popular" },
      ),
    enabled: userId !== null,
  });

  const firstFavorite = favoriteCategories[0];
  const favSet = new Set(favoriteIds);
  const picked = pickedAds.filter((ad) => ad.user_id !== userId).slice(0, HOME_SECTION_AD_COUNT);
  const latestAds = ads.slice(0, 12);

  return (
    <PublicShell>
      <div className="flex w-full items-start">
        {userId !== null && (
          <Sidebar stickyClass="lg:top-[121px] lg:h-[calc(100vh-137px)]" />
        )}

        <div className="min-w-0 flex-1">
          <section className="sm:px-5 sm:pt-5 lg:px-6">
            <HeroCarousel />
          </section>

          <section className="w-full min-w-0 px-3 py-5 sm:px-5 sm:py-6 lg:px-6">
            <div className="min-w-0 space-y-8">
              {picked.length > 0 && (
                <div>
                  <SectionHeading
                    title={t("pickedForYou")}
                    search={
                      firstFavorite === undefined ? { sort: "popular" } : { category: firstFavorite }
                    }
                  />
                  <AdGrid ads={picked} favSet={favSet} collapsed={collapsed} />
                </div>
              )}

              <div>
                <SectionHeading title={t("latestListings")} search={{}} />

                {loadingAds ? (
                  <div
                    className={cn(
                      "grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4",
                      collapsed ? "xl:grid-cols-5" : "xl:grid-cols-4",
                    )}
                  >
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="h-52 animate-pulse rounded-2xl bg-muted" />
                    ))}
                  </div>
                ) : latestAds.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-card">
                    <h3 className="text-xl font-bold text-foreground">{t("noListingsYet")}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{t("beFirstToPost")}</p>
                    <Link
                      to={userId === null ? "/signup" : "/dashboard/create"}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-6 py-3 text-sm font-semibold text-primary-foreground shadow-card hover:opacity-95"
                    >
                      <Plus size={18} /> {t("postAd")}
                    </Link>
                  </div>
                ) : (
                  <AdGrid ads={latestAds} favSet={favSet} collapsed={collapsed} />
                )}
              </div>
            </div>
          </section>

          <section className="w-full px-3 pt-2 pb-12 sm:px-5 lg:px-6">
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand-gradient p-6 text-primary-foreground shadow-card-hover sm:p-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold sm:text-3xl">{t("sellCtaTitle")}</h2>
                <p className="mt-2 text-sm text-primary-foreground/85 sm:text-base">
                  {t("sellCtaSub")}
                </p>
              </div>
              <Link
                to={userId === null ? "/signup" : "/dashboard/create"}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-card px-6 py-3.5 text-sm font-bold text-brand-pink shadow-card transition-transform hover:scale-[1.02]"
              >
                <Plus size={18} /> {t("postAd")}
              </Link>
            </div>
          </section>
        </div>
      </div>
    </PublicShell>
  );
}
