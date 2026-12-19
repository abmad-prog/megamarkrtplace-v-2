import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatJoinDate } from "@/lib/dates";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  Eye,
  Flag,
  Heart,
  MapPin,
  ShoppingBag,
  ChevronRight,
  Handshake,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ListingGallery } from "@/components/ListingGallery";
import { SellerContact } from "@/components/SellerContact";
import { detailCopy } from "@/lib/detail-copy";
import { sellerQueryOptions } from "@/lib/seller-page";
import { fetchSellerStats } from "@/lib/reviews";
import { AdCard } from "@/components/AdCard";
import { isVerifiedSeller } from "@/components/VerifiedBadge";
import { CategorySpecifications } from "@/components/CategorySpecifications";
import { PublicShell } from "@/components/PublicShell";
import { OrderStatusTracker } from "@/components/delivery/OrderStatusTracker";
import { OrderSheet } from "@/components/delivery/OrderSheet";
import { getAdBuyerOrder, getAdOrderInfo, getAdSellerOrder } from "@/lib/delivery.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatDzd, PAYMENT_OPTIONS } from "@/lib/algeria-locations";
import { getVisitorKey } from "@/lib/visitor";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import {
  fetchAdById,
  fetchFavoriteAdIds,
  fetchSimilarAds,
  getLocalizedCategoryName,
  getLocalizedDeliveryName,
  toggleFavoriteAd,
} from "@/lib/marketplace";
import type { AdWithRelations, ReportReason } from "@/lib/marketplace";

export const Route = createFileRoute("/ads/$id")({
  loader: ({ context, params }) =>
    context.queryClient.query({
      queryKey: ["ad", params.id],
      queryFn: () => fetchAdById(params.id),
      staleTime: "static",
    }),
  head: ({ loaderData }) => {
    const ad = loaderData ?? null;
    const title =
      ad === null ? "Listing Details — MEGA Marketplace Algeria" : `${ad.title} — MEGA Marketplace`;
    const description =
      ad === null
        ? "View listing photos, price in DZD, wilaya location, delivery & payment options, and contact the seller directly."
        : `${formatDzd(ad.price, "en")} · ${ad.wilaya}${ad.commune === "" ? "" : ` · ${ad.commune}`}. ${ad.description.replaceAll(/\s+/gu, " ").slice(0, 140)}`;
    const image = ad?.images[0];
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "MEGA Marketplace" },
        {
          name: "twitter:card",
          content: image === undefined ? "summary" : "summary_large_image",
        },
        ...(image === undefined
          ? []
          : [
              { property: "og:image", content: image },
              { property: "og:image:alt", content: ad?.title ?? title },
              { name: "twitter:image", content: image },
            ]),
      ],
    };
  },
  component: AdDetailPage,
});

function AdDetailPage(): React.JSX.Element {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { lang, t } = useI18n();
  const { userId } = useAuth();
  const copy = detailCopy(lang);
  const [reportOpen, setReportOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("SPAM");
  const [reportDesc, setReportDesc] = useState("");

  const { data: ad, isLoading } = useQuery({
    queryKey: ["ad", id],
    queryFn: () => fetchAdById(id),
  });

  const { data: favoriteIds = [] } = useQuery({
    queryKey: ["favorite-ids", userId],
    queryFn: () => (userId === null ? Promise.resolve([]) : fetchFavoriteAdIds(userId)),
    enabled: userId !== null,
  });

  const { data: similarAds = [] } = useQuery({
    queryKey: ["ads", "similar", ad?.categories?.slug, ad?.wilaya, ad?.id],
    queryFn: () => (ad === null || ad === undefined ? [] : fetchSimilarAds(ad)),
    enabled: ad !== null && ad !== undefined,
  });

  const { data: orderInfo } = useQuery({
    queryKey: ["ad-order-info", id],
    queryFn: () => getAdOrderInfo({ data: { adId: id } }),
    refetchInterval: 30_000,
  });
  const { data: buyerOrder } = useQuery({
    queryKey: ["ad-buyer-order", id, userId],
    queryFn: () => getAdBuyerOrder({ data: { adId: id } }),
    enabled: userId !== null && ad !== null && ad !== undefined && ad.user_id !== userId,
    refetchInterval: 30_000,
  });
  const { data: sellerOrder } = useQuery({
    queryKey: ["ad-seller-order", id, userId],
    queryFn: () => getAdSellerOrder({ data: { adId: id } }),
    enabled: userId !== null && ad !== null && ad !== undefined && ad.user_id === userId,
    refetchInterval: 30_000,
  });
  const { data: sellerData } = useQuery({
    ...sellerQueryOptions(ad?.user_id ?? ""),
    enabled: ad !== null && ad !== undefined,
  });
  const { data: sellerStats } = useQuery({
    queryKey: ["seller-stats", ad?.user_id ?? ""],
    queryFn: () => fetchSellerStats(ad?.user_id ?? ""),
    enabled: ad !== null && ad !== undefined,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (ad === null || ad === undefined || (userId !== null && ad.user_id === userId)) {
      return;
    }
    // The database counts each visitor once, signed in or not.
    void (async (): Promise<void> => {
      await supabase.rpc("increment_ad_views", {
        _ad_id: ad.id,
        _visitor_key: getVisitorKey(),
      });
    })();
  }, [ad, userId]);

  const isFavorited = favoriteIds.includes(id);

  async function handleToggleFavorite(): Promise<void> {
    if (userId === null) {
      toast.info(t("loginToSaveFavorites"));
      void navigate({ to: "/login" });
      return;
    }
    const previous = favoriteIds;
    const next = isFavorited ? previous.filter((favId) => favId !== id) : [...previous, id];
    const likeDelta = isFavorited ? -1 : 1;
    queryClient.setQueryData(["favorite-ids", userId], next);
    queryClient.setQueryData<AdWithRelations | null>(["ad", id], (old) =>
      old === null || old === undefined
        ? old
        : { ...old, likes_count: Math.max(0, old.likes_count + likeDelta) },
    );
    try {
      await toggleFavoriteAd(userId, id, isFavorited);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["favorites-full"] }),
        queryClient.invalidateQueries({ queryKey: ["ad", id] }),
        queryClient.invalidateQueries({ queryKey: ["ads"] }),
      ]);
      toast.success(isFavorited ? t("favoriteRemoved") : t("favoriteAdded"));
    } catch {
      queryClient.setQueryData(["favorite-ids", userId], previous);
      queryClient.setQueryData<AdWithRelations | null>(["ad", id], (old) =>
        old === null || old === undefined
          ? old
          : { ...old, likes_count: Math.max(0, old.likes_count - likeDelta) },
      );
      toast.error(t("favoriteError"));
    }
  }

  async function handleReport(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (userId === null) {
      toast.info(t("loginToReport"));
      void navigate({ to: "/login" });
      return;
    }
    const { error } = await supabase.from("reports").insert({
      ad_id: id,
      reported_by_id: userId,
      reason: reportReason,
      description: reportDesc.trim() === "" ? null : reportDesc.trim(),
    });
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("reportSubmitted"));
    setReportOpen(false);
    setReportDesc("");
  }

  if (isLoading) {
    return (
      <PublicShell>
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="h-96 rounded-3xl bg-muted animate-pulse" />
        </div>
      </PublicShell>
    );
  }

  if (ad === null || ad === undefined) {
    return (
      <PublicShell>
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold">{t("listingNotFound")}</h1>
          <Link
            to="/search"
            search={{}}
            className="mt-4 inline-block text-brand-pink font-semibold hover:underline"
          >
            {t("browseAllListings")}
          </Link>
        </div>
      </PublicShell>
    );
  }

  const availableOptions = orderInfo?.delivery_options ?? [];
  const currentCompanies = availableOptions.filter((company) => !company.is_hand_to_hand);
  const hasHandToHand = availableOptions.some((company) => company.is_hand_to_hand);

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <nav
          aria-label={copy.home}
          className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mb-5"
        >
          <Link to="/" className="hover:underline">
            {copy.home}
          </Link>
          <ChevronRight size={12} className="rtl:rotate-180" />
          {ad.categories !== null && (
            <>
              {ad.category_parent !== null && (
                <>
                  <Link
                    to="/search"
                    params={{ slug: ad.category_parent.slug }}
                    className="hover:underline"
                  >
                    {getLocalizedCategoryName(ad.category_parent, lang)}
                  </Link>
                  <ChevronRight size={12} className="rtl:rotate-180" />
                </>
              )}
              <Link
                to="/search"
                search={
                  ad.category_parent === null
                    ? { category: ad.categories.slug }
                    : { category: ad.category_parent.slug, sub: ad.categories.slug }
                }
                className="hover:underline"
              >
                {getLocalizedCategoryName(ad.categories, lang)}
              </Link>
              <ChevronRight size={12} className="rtl:rotate-180" />
            </>
          )}
          <Link to="/search" search={{ wilaya: ad.wilaya }} className="hover:underline">
            {ad.wilaya}
          </Link>
          {ad.commune !== "" && (
            <>
              <ChevronRight size={12} className="rtl:rotate-180" />
              <span>{ad.commune}</span>
            </>
          )}
          <ChevronRight size={12} className="rtl:rotate-180" />
          <span className="truncate max-w-60">{ad.title}</span>
        </nav>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 lg:gap-6 items-start">
          <div className="min-w-0 space-y-6">
            <ListingGallery
              images={ad.images}
              title={ad.title}
              favorited={isFavorited}
              onFavorite={() => {
                void handleToggleFavorite();
              }}
            />
            <div className="space-y-5">
              <div className="space-y-3">
                {ad.categories !== null && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-pink">
                    <Sparkles size={13} /> {getLocalizedCategoryName(ad.categories, lang)}
                  </p>
                )}
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight break-words">
                  {ad.title}
                </h1>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand-gradient">
                    {formatDzd(ad.price, lang)}
                  </p>
                  {ad.negotiable && (
                    <span className="text-sm font-medium text-muted-foreground">
                      {t("negotiable")}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
                  <span>
                    {ad.condition === "NEW"
                      ? t("conditionNew")
                      : ad.condition === "REFURBISHED"
                        ? t("conditionRefurbished")
                        : t("conditionUsed")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} />
                    {ad.wilaya}
                    {ad.commune === "" ? "" : ` · ${ad.commune}`}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye size={14} />
                    {ad.views} {t("views")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart size={14} />
                    {ad.likes_count} {t("likes")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {copy.published}{" "}
                  {new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(
                    new Date(ad.created_at),
                  )}
                </p>
              </div>

              <CategorySpecifications
                categorySlug={ad.categories?.slug}
                parentSlug={ad.category_parent?.slug}
                attributes={ad.attributes}
              />
              <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
                <h2 className="text-sm font-bold mb-2">{t("description")}</h2>
                <p className="text-sm text-foreground/85 whitespace-pre-wrap leading-relaxed">
                  {ad.description}
                </p>
              </div>

              {ad.payment_options.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
                  <h3 className="text-sm font-bold mb-2 inline-flex items-center gap-1.5">
                    <CreditCard size={15} className="text-brand-pink" /> {t("paymentOptions")}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {ad.payment_options.map((optId) => {
                      const found = PAYMENT_OPTIONS.find((p) => p.id === optId);
                      return (
                        <span
                          key={optId}
                          className="px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold"
                        >
                          {found === undefined ? optId : found[lang]}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className="min-w-0">
            <div className="lg:sticky lg:top-24 bg-card rounded-2xl border border-border p-4 space-y-4 shadow-card">
              <Link
                to="/sellers/$id"
                params={{ id: ad.user_id }}
                className="flex items-center gap-3 group"
              >
                <div className="w-12 h-12 rounded-full bg-secondary text-secondary-foreground font-bold flex items-center justify-center overflow-hidden shrink-0">
                  {ad.profiles?.avatar !== null && ad.profiles?.avatar !== undefined ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={ad.profiles.avatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (ad.profiles?.name ?? "S").slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold flex items-center gap-1 group-hover:text-primary">
                    <span className="truncate">{ad.profiles?.name ?? copy.seller}</span>
                    {isVerifiedSeller(ad.profiles) && (
                      <BadgeCheck size={16} className="text-status-info shrink-0" />
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground mt-1">
                    {sellerData !== undefined && (
                      <span>
                        {sellerData.ads.length} {copy.listings}
                      </span>
                    )}
                    {sellerStats !== undefined && sellerStats.reviewsCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-pink">
                        <Star size={13} className="fill-brand-pink text-brand-pink" />
                        {(sellerStats.avgRating ?? 0).toFixed(1)} ({sellerStats.reviewsCount})
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 rtl:rotate-180" />
              </Link>
              {ad.profiles?.created_at !== undefined && ad.profiles.created_at !== null && (
                <p className="text-xs text-muted-foreground">
                  {t("memberSince")} {formatJoinDate(ad.profiles.created_at, lang)}
                </p>
              )}
              {(hasHandToHand || currentCompanies.length > 0) && (
                <section className="border-t border-border pt-4 space-y-2">
                  <h2 className="text-sm font-bold">{t("deliveryOptions")}</h2>
                  {hasHandToHand && (
                    <div className="flex items-start gap-2.5 rounded-md border border-border px-2.5 py-2">
                      <Handshake size={16} className="shrink-0 text-primary mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold">{copy.pickup}</p>
                        <p className="text-[11px] text-muted-foreground">{ad.commune || ad.wilaya}</p>
                      </div>
                    </div>
                  )}
                  {currentCompanies.map((company) => (
                    <div
                      key={company.slug}
                      className="flex items-start gap-2.5 rounded-md border border-border px-2.5 py-2"
                    >
                      <Truck size={16} className="shrink-0 text-primary mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold break-words">
                          {getLocalizedDeliveryName(company, lang)}
                        </p>
                        {company.base_fee_dzd > 0 && (
                          <p className="text-[11px] text-muted-foreground">
                            {copy.deliveryPrice}: {formatDzd(company.base_fee_dzd, lang)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                  {currentCompanies.length > 0 && (
                    <p className="text-xs text-muted-foreground">{copy.deliveryNote}</p>
                  )}
                </section>
              )}
              <SellerContact sellerId={ad.user_id} adId={ad.id} />
              <Button
                variant={isFavorited ? "default" : "outline"}
                className="w-full text-sm font-semibold"
                onClick={() => {
                  void handleToggleFavorite();
                }}
              >
                <Heart className={isFavorited ? "fill-current" : ""} size={16} />
                {isFavorited ? t("savedListing") : t("saveListing")}
              </Button>
              {availableOptions.length > 0 && (userId === null || userId !== ad.user_id) && (
                <Button
                  className="w-full h-10 text-sm font-semibold bg-brand-gradient text-primary-foreground"
                  onClick={() => {
                    setOrderOpen(true);
                  }}
                >
                  <ShoppingBag size={16} /> {t("orderNow")}
                </Button>
              )}
              {userId === ad.user_id && sellerOrder !== null && sellerOrder !== undefined && (
                <section className="border-t border-border pt-3 space-y-2">
                  <h2 className="text-sm font-bold inline-flex items-center gap-1.5">
                    <Truck size={15} className="text-brand-pink" /> {t("ordersTracking")}
                  </h2>
                  <OrderStatusTracker order={sellerOrder} compact />
                </section>
              )}
              <Button
                variant="ghost"
                className="w-full text-muted-foreground text-xs"
                onClick={() => {
                  setReportOpen((value) => !value);
                }}
              >
                <Flag size={13} />
                {t("reportAd")}
              </Button>

              {reportOpen && (
                <form
                  onSubmit={(e) => void handleReport(e)}
                  className="pt-3 border-t border-border space-y-3"
                >
                  <select
                    value={reportReason}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (
                        val === "SPAM" ||
                        val === "FRAUD" ||
                        val === "INAPPROPRIATE" ||
                        val === "FAKE_LISTING" ||
                        val === "HARASSMENT" ||
                        val === "OTHER"
                      ) {
                        setReportReason(val);
                      }
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-muted border border-border text-sm"
                  >
                    <option value="SPAM">{t("reportSpam")}</option>
                    <option value="FRAUD">{t("reportFraud")}</option>
                    <option value="FAKE_LISTING">{t("reportFakeListing")}</option>
                    <option value="INAPPROPRIATE">{t("reportInappropriate")}</option>
                    <option value="HARASSMENT">{t("reportHarassment")}</option>
                    <option value="OTHER">{t("reportOther")}</option>
                  </select>
                  <textarea
                    rows={3}
                    value={reportDesc}
                    onChange={(e) => {
                      setReportDesc(e.target.value);
                    }}
                    placeholder={t("reportDescribeIssue")}
                    className="w-full p-3 rounded-xl bg-muted border border-border text-sm outline-none"
                  />
                  <Button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-status-error text-primary-foreground text-sm font-semibold"
                  >
                    {t("reportSubmit")}
                  </Button>
                </form>
              )}
              {buyerOrder !== null && buyerOrder !== undefined && (
                <div className="border-t border-border pt-4">
                  <OrderStatusTracker order={buyerOrder} compact />
                </div>
              )}
            </div>
          </aside>
        </div>

        {similarAds.length > 0 && (
          <section className="mt-14">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {t("similarListings")}
              </h2>
              <Link
                to="/search"
                search={ad.categories === null ? {} : { category: ad.categories.slug }}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink hover:underline"
              >
                {t("viewAll")} <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {similarAds
                .filter((item) => item.id !== ad.id)
                .slice(0, 4)
                .map((item) => (
                  <AdCard
                    key={item.id}
                    ad={item}
                    initialFavorited={favoriteIds.includes(item.id)}
                  />
                ))}
            </div>
          </section>
        )}
      </div>
      <OrderSheet adId={ad.id} open={orderOpen} onOpenChange={setOrderOpen} />
    </PublicShell>
  );
}
