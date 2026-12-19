import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface StepperData {
  step: number;
  onGoTo: (step: 1 | 2 | 3) => void;
}

/**
 * The three step markers at the top of the form.
 * @param {StepperData} props Component props.
 * @param step The step value.
 * @param onGoTo Handles the GoTo action.
 * @returns The stepper element.
 */
export function AdFormStepper({ step, onGoTo }: StepperData): React.JSX.Element {
  const { t } = useI18n();
  const stepsData: ReadonlyArray<{ num: 1 | 2 | 3; label: string }> = [
    { num: 1, label: t("stepDetails") },
    { num: 2, label: t("stepPricingLocation") },
    { num: 3, label: t("stepPhotosPublish") },
  ];
  return (
    <ol className="flex items-start">
  {stepsData.map((item, index) => {
    const isCurrent = step === item.num;
    const isCompleted = step > item.num;
    return (
      <li key={item.num} className="flex-1 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (item.num < step) {
              onGoTo(item.num);
            }
          }}
          className="flex w-full flex-col items-center gap-2.5 text-center"
        >
          <span className="flex w-full items-center">
            <span
              className={`h-0.5 flex-1 ${
                index === 0
                  ? "bg-transparent"
                  : isCurrent || isCompleted
                    ? "bg-brand-pink"
                    : "bg-border"
              }`}
            />
            <span
              className={`size-10 sm:size-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                isCurrent
                  ? "bg-brand-pink text-primary-foreground ring-4 ring-brand-pink/15"
                  : isCompleted
                    ? "bg-brand-pink text-primary-foreground"
                    : "bg-muted text-muted-foreground border border-border"
              }`}
            >
              {isCompleted ? <Check size={18} /> : item.num}
            </span>
            <span
              className={`h-0.5 flex-1 ${
                index === stepsData.length - 1
                  ? "bg-transparent"
                  : isCurrent || isCompleted
                    ? "bg-brand-pink"
                    : "bg-border"
              }`}
            />
          </span>
          <span
            className={`text-[11px] sm:text-sm font-semibold truncate px-1 ${
              isCurrent ? "text-brand-pink" : "text-muted-foreground"
            }`}
          >
            {item.label}
          </span>
        </button>
      </li>
    );
  })}
    </ol>
  );
}
