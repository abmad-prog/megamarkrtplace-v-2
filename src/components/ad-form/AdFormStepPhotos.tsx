import { ImagePlus, Star, Trash2 } from "lucide-react";
import { formatDzd } from "@/lib/algeria-locations";
import { useI18n } from "@/lib/i18n";
import { SectionHeading } from "./shared";
import type { AdFormPhotosData as Props } from "./shared";

/**
 * Step 3: photos, cover choice and the listing preview.
 * @param {AdFormPhotosData} props Component props.
 * @param maxImages The maxImages value.
 * @param photos The photos value.
 * @param title The title value.
 * @param price The price value.
 * @param negotiable The negotiable value.
 * @param wilaya The wilaya value.
 * @param commune The commune value.
 * @param onFiles Handles the Files action.
 * @param onRemovePhoto Handles the RemovePhoto action.
 * @param onMakeCover Handles the MakeCover action.
 * @returns The step element.
 */
export function AdFormStepPhotos({
  maxImages,
  photos,
  title,
  price,
  negotiable,
  wilaya,
  commune,
  onFiles,
  onRemovePhoto,
  onMakeCover,
}: Props): React.JSX.Element {
  const { lang, t } = useI18n();
  return (
  <div className="space-y-8">
    <div className="space-y-4">
      <SectionHeading title={t("photosLabel", { count: maxImages })} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {photos.map((photo, index) => (
          <div
            key={photo.key}
            className="relative aspect-square rounded-2xl overflow-hidden border border-border bg-muted group"
          >
            <img loading="lazy" decoding="async" src={photo.preview} alt="" className="w-full h-full object-cover" />
            {index === 0 ? (
              <span className="absolute top-2 start-2 rounded-full bg-card/95 px-2.5 py-1 text-[10px] font-bold text-brand-pink shadow-card">
                {t("coverImage")}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onMakeCover(photo.key);
                }}
                aria-label={t("setAsCover")}
                title={t("setAsCover")}
                className="absolute bottom-2 start-2 size-8 rounded-full bg-card/95 text-brand-pink flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Star size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onRemovePhoto(photo.key);
              }}
              aria-label={t("removePhoto")}
              className="absolute top-2 end-2 size-8 rounded-full bg-dark-surface/80 text-primary-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {photos.length < maxImages && (
          <label className="aspect-square rounded-2xl border-2 border-dashed border-border hover:border-brand-pink bg-muted/40 hover:bg-muted/70 flex flex-col items-center justify-center gap-2 cursor-pointer text-muted-foreground hover:text-brand-pink transition-colors">
            <ImagePlus size={26} />
            <span className="text-xs font-semibold">{t("addPhotos")}</span>
            <span className="text-[10px] text-muted-foreground">
              {t("photosCount", { count: photos.length })}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={onFiles}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>

    <div className="rounded-2xl bg-muted/50 border border-border p-5 space-y-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {t("previewListing")}
      </p>
      <p className="font-bold text-foreground">{title.trim()}</p>
      <p className="text-brand-pink font-extrabold text-lg">
        {formatDzd(Number(price) || 0, lang)}
        {negotiable ? ` · ${t("negotiable")}` : ""}
      </p>
      <p className="text-xs text-muted-foreground">
        {wilaya}
        {commune === "" ? "" : ` — ${commune}`} · {t("photosCount", { count: photos.length })}
      </p>
    </div>
  </div>
  );
}
