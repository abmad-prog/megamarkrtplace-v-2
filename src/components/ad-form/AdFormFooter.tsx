import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface FooterData {
  step: number;
  submitLabel: string;
  submitting: boolean;
  uploading: boolean;
  isBanned: boolean;
  onBack: () => void;
  onNext: () => void;
}

/**
 * Back / Next / Publish buttons under the form.
 * @param {FooterData} props Component props.
 * @param step The step value.
 * @param submitLabel The submitLabel value.
 * @param submitting The submitting value.
 * @param uploading The uploading value.
 * @param isBanned The isBanned value.
 * @param onBack Handles the Back action.
 * @param onNext Handles the Next action.
 * @returns The footer element.
 */
export function AdFormFooter({
  step,
  submitLabel,
  submitting,
  uploading,
  isBanned,
  onBack,
  onNext,
}: FooterData): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3 pt-6 border-t border-border">
      {step === 1 ? (
        <div />
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="h-11 px-6 rounded-full border border-border bg-card hover:bg-muted text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft size={16} /> {t("previousStep")}
        </button>
      )}

      {step === 3 ? (
        <button
          type="submit"
          disabled={submitting || uploading || isBanned}
          className="h-11 px-8 rounded-full bg-brand-pink text-primary-foreground text-sm font-bold shadow-card hover:bg-brand-pink/90 disabled:opacity-60"
        >
          {uploading ? t("uploading") : submitting ? t("saving") : submitLabel}
        </button>
      ) : (
        <button
          type="button"
          onClick={onNext}
          className="h-11 px-7 rounded-full bg-brand-pink text-primary-foreground text-sm font-bold shadow-card hover:bg-brand-pink/90 inline-flex items-center gap-2"
        >
          {t("nextStep")} <ArrowRight size={16} className="rtl:rotate-180" />
        </button>
      )}
    </div>
  );
}
