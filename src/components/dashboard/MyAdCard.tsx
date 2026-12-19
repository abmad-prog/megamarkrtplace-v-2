import { Link } from "@tanstack/react-router";
import { CheckCircle2, Edit3, Eye, MapPin, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { formatDzd } from "@/lib/algeria-locations";
import { useI18n } from "@/lib/i18n";
import type { AdStatus } from "@/lib/marketplace";

export interface MyAdRow {
  id: string;
  title: string;
  price: number;
  status: AdStatus;
  views: number;
  wilaya: string;
  images: Array<string>;
  is_featured?: boolean;
}

function statusPillClass(status: AdStatus): string {
  if (status === "ACTIVE") {
    return "border-status-success/30 bg-status-success/10 text-status-success";
  }
  if (status === "SOLD") {
    return "border-status-info/30 bg-status-info/10 text-status-info";
  }
  return "border-border bg-muted text-muted-foreground";
}

interface MyAdCardProps {
  ad: MyAdRow;
  statusLabel: (status: AdStatus) => string;
  onToggleStatus: (adId: string, status: AdStatus) => void;
  onDelete: (adId: string) => void;
  onToggleFeatured?: (adId: string, featured: boolean) => void;
}

/**
 * One listing of the seller, with its actions.
 * @param {MyAdCardProps} props Component props.
 * @param ad The ad value.
 * @param statusLabel The statusLabel value.
 * @param onToggleStatus Handles the ToggleStatus action.
 * @param onDelete Handles the Delete action.
 * @param onToggleFeatured Handles the ToggleFeatured action.
 * @returns The listing card.
 */
export function MyAdCard({
  ad,
  statusLabel,
  onToggleStatus,
  onDelete,
  onToggleFeatured,
}: MyAdCardProps): React.JSX.Element {
  const { lang, t } = useI18n();

  return (
    <div className="bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-card flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:shadow-lg transition-shadow">
      <div className="w-full sm:w-32 h-24 rounded-2xl bg-muted overflow-hidden shrink-0">
        {ad.images[0] === undefined ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
            {t("noPhoto")}
          </div>
        ) : (
          <img
            src={ad.images[0]}
            alt={ad.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusPillClass(ad.status)}`}
          >
            {statusLabel(ad.status)}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Eye size={12} /> {ad.views}
          </span>
          {ad.is_featured === true && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-pink/10 px-2 py-0.5 text-[10px] font-bold text-brand-pink">
              <Sparkles size={11} /> {t("promoted")}
            </span>
          )}
        </div>
        <Link
          to="/ads/$id"
          params={{ id: ad.id }}
          className="block font-bold text-base hover:text-brand-pink line-clamp-1"
        >
          {ad.title}
        </Link>
        <p className="text-sm font-extrabold text-brand-pink">{formatDzd(ad.price, lang)}</p>
        <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin size={12} /> {ad.wilaya}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {ad.status === "ACTIVE" ? (
          <button
            type="button"
            onClick={() =>{  onToggleStatus(ad.id, "SOLD"); }}
            className="px-3.5 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1.5"
          >
            <CheckCircle2 size={14} className="text-status-success" /> {t("markSold")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>{  onToggleStatus(ad.id, "ACTIVE"); }}
            className="px-3.5 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> {t("reactivate")}
          </button>
        )}
        {onToggleFeatured !== undefined && (
          <button
            type="button"
            onClick={() =>{  onToggleFeatured(ad.id, ad.is_featured !== true); }}
            className="px-3.5 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1.5"
            title={t("promoteHint")}
          >
            <Sparkles size={14} className="text-brand-pink" />
            {ad.is_featured === true ? t("promoted") : t("promote")}
          </button>
        )}
        <Link
          to="/dashboard/ads/$id/edit"
          params={{ id: ad.id }}
          className="px-3.5 h-9 rounded-full border border-border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1.5"
        >
          <Edit3 size={14} /> {t("edit")}
        </Link>
        <button
          type="button"
          onClick={() =>{  onDelete(ad.id); }}
          className="size-9 rounded-full border border-border text-status-error hover:bg-muted inline-flex items-center justify-center"
          aria-label={t("delete")}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
