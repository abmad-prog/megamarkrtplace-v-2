import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { BarChart3, Eye, Heart, Star, Users } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { followersCountLabel, useI18n } from "@/lib/i18n";
import { fetchSellerStats } from "@/lib/reviews";
import { formatDzd } from "@/lib/algeria-locations";

interface AnalyticsAd {
  id: string;
  title: string;
  price: number;
  status: string;
  views: number;
  likes_count: number;
  is_featured: boolean;
}

interface AnalyticsData {
  ads: Array<AnalyticsAd>;
  followers: number;
}

function analyticsOptions(userId: string) {
  return queryOptions({
    queryKey: ["seller-analytics", userId],
    queryFn: async (): Promise<AnalyticsData> => {
      const [adsRes, followsRes, stats] = await Promise.all([
        supabase
          .from("ads")
          .select("id, title, price, status, views, likes_count, is_featured")
          .eq("user_id", userId)
          .order("views", { ascending: false })
          .limit(200),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", userId),
        fetchSellerStats(userId),
      ]);
      if (adsRes.error !== null) {
        throw new Error(adsRes.error.message);
      }
      return {
        ads: adsRes.data ?? [],
        followers: followsRes.count ?? stats?.followersCount ?? 0,
      };
    },
    enabled: userId !== "",
  });
}

export const Route = createFileRoute("/_authenticated/dashboard/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — MEGA Marketplace" },
      { name: "description", content: "Views, likes and followers of your listings." },
    ],
  }),
  component: SellerAnalyticsPage,
});

function SellerAnalyticsPage(): React.JSX.Element {
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const { data, isLoading } = useQuery(analyticsOptions(userId ?? ""));

  const ads = data?.ads ?? [];
  const totalViews = ads.reduce((sum, ad) => sum + ad.views, 0);
  const totalLikes = ads.reduce((sum, ad) => sum + ad.likes_count, 0);
  const activeCount = ads.filter((ad) => ad.status === "ACTIVE").length;
  const topAds = ads.slice(0, 5);

  const cards = [
    { label: t("totalViews"), value: `${totalViews}`, icon: Eye },
    { label: t("activeAds"), value: `${activeCount}`, icon: BarChart3 },
    { label: t("totalLikes"), value: `${totalLikes}`, icon: Heart },
    {
      label: t("statsFollowers"),
      value: followersCountLabel(data?.followers ?? 0, t),
      icon: Users,
    },
  ];

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t("analytics")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("analyticsSubtitle")}</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-border bg-card shadow-card p-4 sm:p-5"
            >
              <span className="size-9 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center">
                <card.icon size={17} />
              </span>
              <p className="mt-3 text-2xl font-extrabold truncate">{card.value}</p>
              <p className="mt-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {card.label}
              </p>
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <h2 className="px-5 py-4 text-sm font-bold border-b border-border flex items-center gap-2">
            <Star size={16} className="text-brand-pink" />
            {t("topAds")}
          </h2>
          {isLoading ? (
            <div className="p-5 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : topAds.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground text-center">{t("noListingsHere")}</p>
          ) : (
            <div className="divide-y divide-border">
              {topAds.map((ad) => (
                <div key={ad.id} className="px-5 py-3 flex items-center gap-3">
                  <Link
                    to="/ads/$id"
                    params={{ id: ad.id }}
                    className="flex-1 min-w-0 font-semibold text-sm hover:text-brand-pink truncate"
                  >
                    {ad.title}
                  </Link>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {formatDzd(ad.price, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    <Eye size={13} /> {ad.views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
