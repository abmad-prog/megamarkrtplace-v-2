import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Handshake,
  MapPin,
  Phone,
  Star,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/PublicShell";
import { AdCard } from "@/components/AdCard";
import { FollowButton } from "@/components/FollowButton";
import { StarRating } from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { detailCopy } from "@/lib/detail-copy";
import { sellerQueryOptions } from "@/lib/seller-page";
import { fetchSellerReviews, fetchSellerStats } from "@/lib/reviews";
import { formatJoinDate, relativeDate } from "@/lib/dates";
import { DELIVERY_OPTIONS, PAYMENT_OPTIONS } from "@/lib/algeria-locations";

const ReviewDialog = lazy(async () => {
  const mod = await import("@/components/ReviewDialog");
  return { default: mod.ReviewDialog };
});

type SellerTab = "listings" | "reviews" | "about";

export const Route = createFileRoute("/sellers/$id")({
  loader: ({ params, context }) =>
    context.queryClient.query({ ...sellerQueryOptions(params.id), staleTime: "static" }),
  head: ({ loaderData }) => {
    const title = `${loaderData?.account?.display_name ?? loaderData?.profile?.name ?? "Seller"} — MEGA Marketplace`;
    const description =
      loaderData?.account?.bio ??
      loaderData?.profile?.bio ??
      "Explore this seller’s active listings in Algeria and contact them on MEGA Marketplace.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: SellerPage,
  errorComponent: SellerError,
  notFoundComponent: SellerNotFound,
});

function SellerError(): React.JSX.Element {
  const { lang } = useI18n();
  const copy = detailCopy(lang);
  const router = useRouter();
  return (
    <PublicShell>
      <div role="alert" className="py-20 px-6 text-center space-y-4">
        <h1 className="text-xl font-bold">{copy.error}</h1>
        <Button
          onClick={() => {
            void router.invalidate();
          }}
        >
          {copy.retry}
        </Button>
      </div>
    </PublicShell>
  );
}

function SellerNotFound(): React.JSX.Element {
  const { lang } = useI18n();
  return (
    <PublicShell>
      <h1 className="py-20 px-6 text-center text-xl font-bold">{detailCopy(lang).notFound}</h1>
    </PublicShell>
  );
}

interface StatCellProps {
  value: string;
  label: string;
  accent?: boolean;
  star?: boolean;
}

function StatCell({ value, label, accent = false, star = false }: StatCellProps): React.JSX.Element {
  return (
    <div className="px-3 py-3 sm:px-5 sm:py-4 min-w-0">
      <p
        className={`flex items-center gap-1 text-lg sm:text-2xl font-extrabold tracking-tight ${
          accent ? "text-brand-pink" : "text-foreground"
        }`}
      >
        <span className="truncate">{value}</span>
        {star && <Star size={15} className="shrink-0 fill-brand-pink text-brand-pink" />}
      </p>
      <p className="mt-0.5 text-[9px] sm:text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
    </div>
  );
}

function SellerPage(): React.JSX.Element {
  const { id } = Route.useParams();
  const { data, refetch } = useSuspenseQuery(sellerQueryOptions(id));
  const { lang, t } = useI18n();
  const { userId } = useAuth();
  const copy = detailCopy(lang);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<SellerTab>("listings");
  const [reviewOpen, setReviewOpen] = useState(false);
  const seller = data.profile;
  const acct = data.account ?? null;
  const displayName = acct?.display_name ?? seller?.name ?? null;
  const displayAvatar = acct?.avatar ?? seller?.avatar ?? null;
  const displayBio = acct?.bio ?? seller?.bio ?? null;
  const displayWilaya = acct?.wilaya ?? seller?.wilaya ?? null;
  const displayCommune = acct?.commune ?? seller?.commune ?? null;
  const displayPhone = acct?.phone ?? seller?.phone ?? null;

  const { data: stats } = useQuery({
    queryKey: ["seller-stats", id],
    queryFn: () => fetchSellerStats(id),
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["seller-reviews", id],
    queryFn: () => fetchSellerReviews(id),
  });

  if (seller === null) {
    return (
      <PublicShell>
        <div className="max-w-6xl mx-auto px-6 py-20 text-center">
          <h1 className="text-2xl font-bold">{copy.notFound}</h1>
          <Button asChild variant="link">
            <Link to="/search" search={{}}>
              {t("browseAds")}
            </Link>
          </Button>
        </div>
      </PublicShell>
    );
  }

  const isVerified = seller.email_verified === true && seller.phone_verified === true;
  const distinctLocation = Array.from(new Set([displayCommune, displayWilaya].filter((value): value is string => value !== null && value !== "")));
  const location = distinctLocation.join(" · ");
  const ratingLabel =
    stats === undefined || stats.avgRating === null ? "—" : stats.avgRating.toFixed(1);
  const reviewsLabel = `${stats?.reviewsCount ?? reviews.length} ${t("statsReviews")}`;
  const publicPhone = displayPhone !== null && displayPhone !== "" ? displayPhone : null;
  const deliveryLabels = (acct?.delivery_options ?? seller.delivery_options ?? []).flatMap((deliveryId) => {
    const option = DELIVERY_OPTIONS.find((item) => item.id === deliveryId);
    return option === undefined ? [] : [{ id: deliveryId, label: option[lang] }];
  });
  const paymentLabels = (acct?.payment_options ?? seller.payment_options ?? []).flatMap((paymentId) => {
    const option = PAYMENT_OPTIONS.find((item) => item.id === paymentId);
    return option === undefined ? [] : [{ id: paymentId, label: option[lang] }];
  });
  const mapParts = [acct?.address, displayCommune, displayWilaya, "Algeria"]
    .flatMap((value) => {
      const trimmed = (value ?? "").trim();
      return trimmed === "" ? [] : [trimmed];
    });
  const mapQuery = mapParts.join(", ");

  function openReviewDialog(): void {
    if (userId === null) {
      toast.info(t("loginToReview"));
      void navigate({ to: "/login" });
      return;
    }
    setReviewOpen(true);
  }

  return (
    <PublicShell>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <div className="relative shrink-0">
              <div className="size-28 sm:size-32 overflow-hidden bg-muted border border-border flex items-center justify-center text-3xl font-bold text-primary rounded-full">
                {displayAvatar === null || displayAvatar === "" ? (
                  (displayName ?? "S").slice(0, 2).toUpperCase()
                ) : (
                  <img loading="lazy" decoding="async" src={displayAvatar} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              {isVerified && (
                <span className="absolute -bottom-0.5 -end-0.5 rounded-full bg-card p-1 shadow-card">
                  <BadgeCheck className="size-6 text-status-info" aria-label={t("verifiedBadge")} />
                </span>
              )}
            </div>
            <div className="min-w-0">
                              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight flex flex-wrap items-center gap-2 break-words">
                {displayName ?? copy.seller}
                {isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-status-info/12 px-2.5 py-1 text-xs font-semibold text-status-info">
                    <BadgeCheck size={14} aria-hidden />
                    {t("verifiedBadge")}
                  </span>
                )}
              </h1>
              {(seller.account_type !== null || acct?.account_type !== null) && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-pink/10 px-3 py-1 text-[11px] font-semibold text-brand-pink">
                  {t("accountIndividual")}
                </span>
              )}
              <p className="mt-2 text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                {location !== "" && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={15} className="shrink-0" />
                    {location}
                  </span>
                )}
                {seller.created_at !== null && (
                  <>
                    {location !== "" && (
                      <span aria-hidden className="text-muted-foreground/60">
                        •
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} className="shrink-0" />
                      {t("memberSince")} {formatJoinDate(seller.created_at, lang)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <FollowButton
              sellerId={id}
              followers={stats?.followersCount ?? data.followers}
              showCount={false}
              className="h-11 rounded-full px-6 bg-brand-pink text-primary-foreground hover:bg-brand-pink/90"
            />
          </div>
        </header>

        <section
          aria-label={t("sellerStats")}
          className="mt-6 grid grid-cols-2 rounded-2xl border border-border bg-card shadow-card overflow-hidden divide-x divide-border rtl:divide-x-reverse sm:grid-cols-4"
        >
          <StatCell
            value={`${stats?.listingsCount ?? data.ads.length}`}
            label={t("statsListings")}
            accent
          />
          <StatCell value={`${stats?.followersCount ?? data.followers}`} label={t("statsFollowers")} />
          <StatCell value={ratingLabel} label={reviewsLabel} star={stats?.avgRating !== null && stats !== undefined} />
          <StatCell value={`${stats?.responseRate ?? 0}%`} label={t("statsResponseRate")} />
        </section>

        <div role="tablist" aria-label={copy.member} className="mt-8 flex gap-6 border-b border-border">
          {(
            [
              ["listings", `${copy.listings} (${data.ads.length})`],
              ["reviews", `${t("reviewsTab")} (${reviews.length})`],
              ["about", copy.about],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              aria-controls={`seller-${key}`}
              id={`seller-${key}-tab`}
              onClick={() => {
                setTab(key);
              }}
              className={`pb-3 -mb-px border-b-2 text-sm font-semibold transition-colors ${
                tab === key
                  ? "border-brand-pink text-brand-pink"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "listings" && (
          <section role="tabpanel" id="seller-listings" aria-labelledby="seller-listings-tab" className="py-8">
            {data.ads.length === 0 ? (
              <p className="py-12 text-center text-muted-foreground">{copy.noListings}</p>
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5">
                {data.ads.map((ad) => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "reviews" && (
          <section role="tabpanel" id="seller-reviews" aria-labelledby="seller-reviews-tab" className="py-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <StarRating rating={stats?.avgRating ?? 0} size={16} />
                <span className="font-semibold text-foreground">{ratingLabel}</span>
                <span>· {reviews.length}</span>
              </p>
              <Button
                className="h-10 rounded-full px-5 bg-brand-pink text-primary-foreground hover:bg-brand-pink/90"
                onClick={openReviewDialog}
              >
                <Star size={16} />
                {t("addReview")}
              </Button>
            </div>
            {reviews.length === 0 ? (
              <p className="py-12 text-center text-muted-foreground">{t("noReviewsYet")}</p>
            ) : (
              <div className="space-y-3">
                {reviews.map(({ review, buyer }) => (
                  <article
                    key={review.id}
                    className="rounded-3xl border border-border bg-card shadow-card p-5 sm:p-6"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-secondary text-secondary-foreground text-xs font-bold flex items-center justify-center overflow-hidden shrink-0">
                        {buyer?.avatar === null || buyer?.avatar === undefined ? (
                          (buyer?.name ?? "U").slice(0, 2).toUpperCase()
                        ) : (
                          <img loading="lazy" decoding="async" src={buyer.avatar} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold truncate">{buyer?.name ?? copy.seller}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {relativeDate(review.created_at, lang)}
                        </p>
                      </div>
                      <StarRating rating={review.rating} />
                    </div>
                    {review.comment !== null && review.comment !== "" && (
                      <p className="mt-3 text-sm leading-6 whitespace-pre-wrap break-words">
                        {review.comment}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "about" && (
          <section
            role="tabpanel"
            id="seller-about"
            aria-labelledby="seller-about-tab"
            className="py-6"
          >
            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
              <div className="order-1 space-y-3 min-w-0">
                <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                      <UserRound size={16} />
                    </span>
                    <h2 className="text-sm font-bold">{copy.about}</h2>
                  </div>
                  <p className="mt-2 text-sm leading-6 whitespace-pre-wrap break-words text-muted-foreground">
                    {displayBio ?? copy.noBio}
                  </p>
                </div>

                {publicPhone !== null && (
                  <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3 flex items-center gap-2.5">
                    <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                      <Phone size={16} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold">{t("aboutPhone")}</h2>
                      <a
                        href={`tel:${publicPhone}`}
                        className="text-sm font-semibold tracking-wide text-muted-foreground hover:text-brand-pink"
                        dir="ltr"
                      >
                        {publicPhone}
                      </a>
                    </div>
                  </div>
                )}



                <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                      <Truck size={16} />
                    </span>
                    <h2 className="text-sm font-bold">{t("aboutDelivery")}</h2>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {deliveryLabels.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("noDeliveryDetails")}</p>
                    ) : (
                      deliveryLabels.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold"
                        >
                          {item.id === "hand_to_hand" ? (
                            <Handshake size={14} className="text-brand-pink" />
                          ) : (
                            <Truck size={14} className="text-brand-pink" />
                          )}
                          {item.label}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                      <CreditCard size={16} />
                    </span>
                    <h2 className="text-sm font-bold">{t("aboutPayment")}</h2>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {paymentLabels.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("noPaymentDetails")}</p>
                    ) : (
                      paymentLabels.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold"
                        >
                          <CreditCard size={14} className="text-brand-pink" />
                          {item.label}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {mapQuery !== "" && (
                <div className="order-2 rounded-2xl border border-border bg-card shadow-card overflow-hidden flex flex-col h-60 lg:h-72 min-w-0">
                  <div className="flex items-center gap-2 px-4 py-3 shrink-0">
                    <MapPin size={16} className="text-brand-pink shrink-0" />
                    <span className="text-sm font-bold">{t("aboutLocation")}</span>
                    <span className="text-sm text-muted-foreground truncate">{location}</span>
                  </div>
                  <iframe
                    title={`${t("aboutLocation")} — ${location}`}
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                    className="w-full flex-1 min-h-0 border-0"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          </section>
        )}
      </div>
      {reviewOpen && userId !== null && (
        <Suspense fallback={null}>
        <ReviewDialog
          sellerId={id}
          buyerId={userId}
          adId={null}
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: ["seller-reviews", id] });
            void queryClient.invalidateQueries({ queryKey: ["seller-stats", id] });
            void refetch();
          }}
        />
        </Suspense>
      )}
    </PublicShell>
  );
}
