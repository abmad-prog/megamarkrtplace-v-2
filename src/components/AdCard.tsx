import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Heart, MapPin, Star, Truck } from "lucide-react";
import { toast } from "sonner";
import { formatDzd } from "@/lib/algeria-locations";
import { relativeDate } from "@/lib/dates";
import { detailCopy } from "@/lib/detail-copy";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { toggleFavoriteAd } from "@/lib/marketplace";
import { VerifiedBadge, isVerifiedSeller } from "@/components/VerifiedBadge";
import { fetchSellerStats } from "@/lib/reviews";
import type { AdWithRelations } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

interface AdCardProps {
  ad: AdWithRelations;
  initialFavorited?: boolean;
  /** Bigger photo and text, for wide two-column grids. */
  large?: boolean;
  onFavoriteChange?: (adId: string, favorited: boolean) => void;
}

export function AdCard({
  ad,
  initialFavorited = false,
  large = false,
  onFavoriteChange,
}: AdCardProps): React.JSX.Element {
  const [favorited, setFavorited] = useState(initialFavorited);
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const copy = detailCopy(lang);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: sellerStats } = useQuery({
    queryKey: ["seller-stats", ad.user_id],
    queryFn: () => fetchSellerStats(ad.user_id),
    staleTime: 60_000,
  });

  useEffect(() => {
    setFavorited(initialFavorited);
  }, [initialFavorited]);

  const firstImage = ad.images[0];
  const conditionLabel =
    ad.condition === "NEW"
      ? t("conditionNew")
      : ad.condition === "REFURBISHED"
        ? t("conditionRefurbished")
        : t("conditionUsed");

  async function handleFavorite(e: React.MouseEvent): Promise<void> {
    e.preventDefault();
    e.stopPropagation();
    if (userId === null) {
      toast.info(t("loginToSaveFavorites"));
      void navigate({ to: "/login" });
      return;
    }
    const prev = favorited;
    setFavorited(!prev);
    try {
      const next = await toggleFavoriteAd(userId, ad.id, prev);
      onFavoriteChange?.(ad.id, next);
      void queryClient.invalidateQueries({ queryKey: ["favorite-ids", userId] });
      void queryClient.invalidateQueries({ queryKey: ["ad", ad.id] });
      void queryClient.invalidateQueries({ queryKey: ["ads"] });
      void queryClient.invalidateQueries({ queryKey: ["favorites-full"] });
    } catch {
      setFavorited(prev);
      toast.error(t("favoriteError"));
    }
  }

  return (
    <Link to="/ads/$id" params={{ id: ad.id }} className="group block h-full">
      <div className="bg-card rounded-[16px] shadow-card border border-border overflow-hidden transition-all duration-300 group-hover:shadow-card-hover group-hover:-translate-y-0.5 h-full flex flex-col">
        <div
          className={cn(
            "relative bg-muted overflow-hidden",
            large ? "aspect-[4/3] sm:aspect-[16/9]" : "aspect-[16/9]",
          )}
        >
          {firstImage === undefined ? (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
              {t("noPhoto")}
            </div>
          ) : (
            <img
              src={firstImage}
              alt={ad.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )}

          {ad.is_featured && (
            <span className="absolute top-1.5 start-1.5 rounded-full bg-brand-gradient px-1.5 py-0.5 text-[8px] sm:text-[10px] font-semibold text-primary-foreground shadow-card">
              {t("featured")}
            </span>
          )}

          <button
            type="button"
            onClick={(e) => void handleFavorite(e)}
            aria-label={favorited ? t("favoriteRemove") : t("favoriteAdd")}
            className="absolute top-1.5 end-1.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-card/95 flex items-center justify-center shadow-card hover:scale-105 transition-transform"
          >
            <Heart
              size={14}
              className={cn(
                favorited ? "fill-brand-pink text-brand-pink" : "text-muted-foreground",
              )}
            />
          </button>

          <span className="absolute bottom-1.5 start-1.5 rounded-full bg-dark-surface/80 px-1.5 py-0.5 text-[8px] sm:text-[10px] font-medium text-primary-foreground">
            {conditionLabel}
          </span>
        </div>

        <div className={cn("flex-1 flex flex-col", large ? "p-2.5 sm:p-4" : "p-2 sm:p-3")}>
          <div className="flex items-baseline justify-between gap-2 min-w-0 w-full">
            <p
              className={cn(
                "font-extrabold text-brand-gradient truncate min-w-0",
                large ? "text-sm sm:text-xl" : "text-xs sm:text-base",
              )}
              title={formatDzd(ad.price, lang)}
            >
              {formatDzd(ad.price, lang)}
            </p>
            {ad.negotiable && (
              <span className="shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] font-medium text-muted-foreground">
                {t("negotiable")}
              </span>
            )}
          </div>
          <h3
            className={cn(
              "font-semibold text-foreground mt-0.5 line-clamp-2",
              large ? "text-xs sm:text-sm sm:line-clamp-2" : "text-[11px] sm:text-xs sm:line-clamp-1",
            )}
          >
            {ad.title}
          </h3>
          <div className="mt-1 flex items-center gap-1 min-w-0 text-[9px] sm:text-[11px]">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void navigate({ to: "/sellers/$id", params: { id: ad.user_id } });
              }}
              className="inline-flex items-center gap-1 min-w-0 hover:text-primary"
            >
              <span className="truncate font-medium text-muted-foreground">
                {ad.profiles?.name ?? copy.seller}
              </span>
              {isVerifiedSeller(ad.profiles) && <VerifiedBadge size={13} />}
              {sellerStats !== undefined && sellerStats.reviewsCount > 0 && (
                <span className="shrink-0 inline-flex items-center gap-0.5 font-semibold text-brand-pink">
                  <Star size={12} className="fill-brand-pink text-brand-pink" />
                  {(sellerStats.avgRating ?? 0).toFixed(1)} ({sellerStats.reviewsCount})
                </span>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[11px] text-muted-foreground mt-1.5">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin size={12} className="shrink-0" />
              <span className="truncate">
                {ad.wilaya}
                {ad.commune === "" ? "" : `, ${ad.commune}`}
              </span>
            </span>
            <span className="shrink-0 whitespace-nowrap">{relativeDate(ad.created_at, lang)}</span>
          </div>
          <div
            className={cn(
              "items-center gap-2.5 text-muted-foreground mt-1.5",
              large ? "flex text-[10px] sm:text-[11px]" : "hidden sm:flex text-[11px]",
            )}
          >
            <span className="inline-flex items-center gap-1">
              <Heart size={12} className="text-brand-pink" />
              {ad.likes_count} {t("likes")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye size={12} />
              {ad.views} {t("views")}
            </span>
          </div>
          {ad.delivery_options.length > 0 && (
            <div className="mt-1.5 pt-1.5 border-t border-border flex items-center gap-1 text-[9px] sm:text-[10px] text-muted-foreground">
              <Truck size={11} className="text-brand-pink shrink-0" />
              <span className="truncate">
                {t("deliveryOptionsCount", { count: ad.delivery_options.length })}
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
