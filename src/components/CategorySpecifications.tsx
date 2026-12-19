import {
  formatSpecValue,
  getSpecFields,
  isEmptySpecValue,
  readAttributes,
  specFieldLabel,
  specOptionLabel,
  specUnitLabel,
} from "@/lib/category-fields";
import type { AdAttributes, SpecField } from "@/lib/category-fields";
import type { Json } from "@/integrations/supabase/types";
import { useI18n } from "@/lib/i18n";

export function SpecificationInputs({
  fields,
  values,
  onChange,
}: {
  fields: Array<SpecField>;
  values: AdAttributes;
  onChange: (values: AdAttributes) => void;
}): React.JSX.Element | null {
  const { lang } = useI18n();
  if (fields.length === 0) {
    return null;
  }
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold">{lang === "ar" ? "المواصفات" : "Specifications"}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => {
          const unit = specUnitLabel(field, lang);
          return (
            <label key={field.key} className="block text-xs font-semibold">
              {specFieldLabel(field, lang)}
              {unit === undefined ? "" : ` (${unit})`}
              {field.type === "select" ? (
                <select
                  aria-label={specFieldLabel(field, lang)}
                  value={values[field.key] ?? ""}
                  onChange={(event) => {
                    onChange({ ...values, [field.key]: event.target.value });
                  }}
                  className="mt-1.5 w-full h-11 px-3 rounded-md bg-muted border border-border text-sm"
                >
                  <option value="">—</option>
                  {(field.options ?? []).map((option) => (
                    <option key={option[0]} value={option[0]}>
                      {specOptionLabel(field, option[0], lang)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  aria-label={specFieldLabel(field, lang)}
                  type={field.type === "number" ? "number" : "text"}
                  min={field.min}
                  max={field.max}
                  maxLength={field.type === "number" ? undefined : 500}
                  value={values[field.key] ?? ""}
                  onChange={(event) => {
                    onChange({
                      ...values,
                      [field.key]:
                        field.type === "number" && event.target.value !== ""
                          ? Number(event.target.value)
                          : event.target.value,
                    });
                  }}
                  className="mt-1.5 w-full h-11 px-3 rounded-md bg-muted border border-border text-sm"
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function CategorySpecifications({
  categorySlug,
  parentSlug,
  attributes,
}: {
  categorySlug: string | null | undefined;
  /** Parent slug of the category, used when the ad sits on a subcategory. */
  parentSlug?: string | null | undefined;
  attributes: Json;
}): React.JSX.Element | null {
  const { lang } = useI18n();
  const fields = getSpecFields(categorySlug, parentSlug);
  const values = readAttributes(attributes);
  const visibleFields = fields.filter((field) => !isEmptySpecValue(values[field.key]));
  if (visibleFields.length === 0) {
    return null;
  }
  return (
    <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <h2 className="text-base font-bold mb-4">
        {lang === "ar" ? "المواصفات" : lang === "fr" ? "Spécifications" : "Specifications"}
      </h2>
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {visibleFields.map((field) => (
          <div key={field.key} className="min-w-0 rounded-xl bg-surface-soft border border-border p-3">
            <dt className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              {specFieldLabel(field, lang)}
            </dt>
            <dd className="text-sm font-semibold break-words mt-1">
              {formatSpecValue(field, values[field.key] ?? "", lang)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
