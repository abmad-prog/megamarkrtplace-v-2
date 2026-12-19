import { RefreshCw, Sparkles, Tag } from "lucide-react";
import { getLocalizedCategoryName } from "@/lib/marketplace";
import type { AdCondition } from "@/lib/marketplace";
import { SpecificationInputs } from "@/components/CategorySpecifications";
import { useI18n } from "@/lib/i18n";
import { SectionHeading, fieldClass, labelClass } from "./shared";
import type { AdFormStepData as Props } from "./shared";

/**
 * Step 1: title, category, subcategory, condition, specs and description.
 * @param {AdFormStepData} props Component props.
 * @param title The title value.
 * @param description The description value.
 * @param condition The condition value.
 * @param attributes The attributes value.
 * @param specFields The specFields value.
 * @param categoryLevels The categoryLevels value.
 * @param parentIcon The parentIcon value.
 * @param onTitle Handles the Title action.
 * @param onDescription Handles the Description action.
 * @param onCondition Handles the Condition action.
 * @param onAttributes Handles the Attributes action.
 * @param onPickLevel Handles the PickLevel action.
 * @returns The step element.
 */
export function AdFormStepDetails({
  title,
  description,
  condition,
  attributes,
  specFields,
  categoryLevels,
  parentIcon: ParentIcon,
  onTitle,
  onDescription,
  onCondition,
  onAttributes,
  onPickLevel,
}: Props): React.JSX.Element {
  const { lang, t } = useI18n();
  const conditionOptionsData: ReadonlyArray<{ id: AdCondition; label: string; icon: React.ElementType }> = [
    { id: "NEW", label: t("conditionNew"), icon: Sparkles },
    { id: "USED", label: t("conditionUsed"), icon: Tag },
    { id: "REFURBISHED", label: t("conditionRefurbished"), icon: RefreshCw },
  ];
  return (
  <div className="space-y-6">
    <SectionHeading title={t("stepDetails")} />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div className="sm:col-span-2">
        <label className={labelClass}>
          {t("titleLabel")}
          <span className="text-brand-pink"> *</span>
        </label>
        <input
          type="text"
          required
          minLength={4}
          maxLength={120}
          value={title}
          onChange={(e) => {
            onTitle(e.target.value);
          }}
          placeholder={t("titlePlaceholder")}
          className={fieldClass}
        />
      </div>

      {categoryLevels.map((level, index) => {
        const isRoot = index === 0;
        const Icon = isRoot ? ParentIcon : null;
        return (
          <div key={isRoot ? "root" : `level-${String(index)}`}>
            <label className={labelClass}>
              {isRoot ? t("categoryLabel") : t("subcategoryLabel")}
              {isRoot && <span className="text-brand-pink"> *</span>}
            </label>
            <div className="relative">
              {Icon !== null && (
                <Icon
                  size={17}
                  className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-brand-pink"
                />
              )}
              <select
                required={isRoot}
                aria-label={isRoot ? t("categoryLabel") : t("subcategoryLabel")}
                value={level.value}
                onChange={(e) => {
                  onPickLevel(index, e.target.value);
                }}
                className={isRoot ? `${fieldClass} ps-11` : fieldClass}
              >
                {!isRoot && <option value="">{t("allSubcategories")}</option>}
                {level.options.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getLocalizedCategoryName(cat, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );
      })}

      <div>
        <label className={labelClass}>{t("conditionLabel")}</label>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted/60 border border-border p-1">
          {conditionOptionsData.map((option) => {
            const active = condition === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onCondition(option.id);
                }}
                className={`inline-flex items-center justify-center gap-1.5 h-10 rounded-lg px-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-card text-brand-pink shadow-card"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={15} />
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>

    <SpecificationInputs fields={specFields} values={attributes} onChange={onAttributes} />
    <div>
      <label className={labelClass}>
        {t("descriptionLabel")}
        <span className="text-brand-pink"> *</span>
      </label>
      <textarea
        required
        minLength={10}
        rows={6}
        value={description}
        onChange={(e) => {
          onDescription(e.target.value);
        }}
        placeholder={t("descriptionPlaceholder")}
        className="w-full p-4 rounded-xl bg-muted/60 border border-border text-sm outline-none transition-colors focus:border-brand-pink focus:bg-card"
      />
    </div>
  </div>
  );
}
