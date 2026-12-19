import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { fetchMySellerReview, saveSellerReview } from "@/lib/reviews";

interface ReviewDialogProps {
  sellerId: string;
  buyerId: string;
  adId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function ReviewDialog({
  sellerId,
  buyerId,
  adId,
  open,
  onOpenChange,
  onSaved,
}: ReviewDialogProps): React.JSX.Element {
  const { t } = useI18n();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setErrorText(null);
    const load = async (): Promise<void> => {
      try {
        const existing = await fetchMySellerReview(sellerId, buyerId, adId);
        if (cancelled) {
          return;
        }
        setEditing(existing !== null);
        setRating(existing?.rating ?? 0);
        setComment(existing?.comment ?? "");
      } catch {
        if (!cancelled) {
          setRating(0);
          setComment("");
        }
      }
    };
    if (open) {
      void load();
    }
    return () => {
      cancelled = true;
    };
  }, [open, sellerId, buyerId, adId]);

  async function submit(): Promise<void> {
    if (rating < 1) {
      setErrorText(t("reviewChooseStars"));
      return;
    }
    setSaving(true);
    setErrorText(null);
    try {
      await saveSellerReview({ sellerId, buyerId, adId, rating, comment });
      toast.success(t("reviewSaved"));
      onSaved();
      onOpenChange(false);
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      setErrorText(code === "42501" ? t("reviewNeedsChat") : t("reviewSaveError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("reviewDialogTitle")}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="space-y-4"
        >
          <div>
            <p className="text-xs font-semibold mb-2">{t("reviewStarsLabel")}</p>
            <div className="flex items-center gap-1" role="radiogroup" aria-label={t("reviewStarsLabel")}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value}`}
                  onClick={() => {
                    setRating(value);
                    setErrorText(null);
                  }}
                  className="p-1 rounded-md hover:bg-muted"
                >
                  <Star
                    size={30}
                    className={
                      value <= rating
                        ? "fill-brand-pink text-brand-pink"
                        : "text-muted-foreground/40"
                    }
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-semibold mb-2"
            >
              {t("reviewCommentLabel")}
            </label>
            <textarea
              id="review-comment"
              rows={4}
              maxLength={600}
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
              }}
              className="w-full rounded-xl bg-muted border border-border p-3 text-sm outline-none focus:border-brand-pink"
            />
          </div>
          {errorText !== null && (
            <p role="alert" className="text-xs font-semibold text-destructive">
              {errorText}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? t("sending") : editing ? t("reviewUpdate") : t("reviewSubmit")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
