import { Check } from "lucide-react";
import { ALGERIA_WILAYAS, PAYMENT_OPTIONS, formatDzd } from "@/lib/algeria-locations";
import { getLocalizedDeliveryName } from "@/lib/marketplace";
import { useI18n } from "@/lib/i18n";
import { SectionHeading, fieldClass, labelClass } from "./shared";
import type { AdFormPricingData as Props } from "./shared";

/**
 * Step 2: price, negotiation, wilaya, commune, phone, delivery and payment.
 * @param {AdFormPricingData} props Component props.
 * @param price The price value.
 * @param negotiable The negotiable value.
 * @param wilaya The wilaya value.
 * @param commune The commune value.
 * @param communes The communes value.
 * @param phone The phone value.
 * @param deliveryCompanies The deliveryCompanies value.
 * @param deliveryOptions The deliveryOptions value.
 * @param paymentOptions The paymentOptions value.
 * @param onPrice Handles the Price action.
 * @param onNegotiable Handles the Negotiable action.
 * @param onWilaya Handles the Wilaya action.
 * @param onCommune Handles the Commune action.
 * @param onPhone Handles the Phone action.
 * @param onToggleDelivery Handles the ToggleDelivery action.
 * @param onTogglePayment Handles the TogglePayment action.
 * @returns The step element.
 */
export function AdFormStepPricing({
  price,
  negotiable,
  wilaya,
  commune,
  communes,
  phone,
  deliveryCompanies,
  deliveryOptions,
  paymentOptions,
  onPrice,
  onNegotiable,
  onWilaya,
  onCommune,
  onPhone,
  onToggleDelivery,
  onTogglePayment,
}: Props): React.JSX.Element {
  const { lang, t } = useI18n();
  return (
    <div className="space-y-8">
      <SectionHeading title={t("stepPricingLocation")} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>
            {t("priceLabel")}
            <span className="text-brand-pink"> *</span>
          </label>
          <div className="relative">
            <input
              type="number"
              required
              min={0}
              step={1}
              value={price}
              onChange={(e) => {
                onPrice(e.target.value);
              }}
              placeholder="25000"
              className={`${fieldClass} pe-16`}
            />
            <span className="absolute inset-y-0 end-4 flex items-center text-xs font-bold text-muted-foreground">
              DZD
            </span>
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:mt-7 cursor-pointer hover:bg-muted/60 transition-colors">
          <input
            type="checkbox"
            checked={negotiable}
            onChange={(e) => {
              onNegotiable(e.target.checked);
            }}
            className="mt-0.5 size-4 accent-brand-pink"
          />
          <span className="text-sm font-medium leading-5">{t("negotiablePrice")}</span>
        </label>

        <div>
          <label className={labelClass}>{t("wilayaLabel")}</label>
          <select
            required
            value={wilaya}
            onChange={(e) => {
              onWilaya(e.target.value);
            }}
            className={fieldClass}
          >
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>
                {w.code} - {lang === "ar" ? w.nameAr : w.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>{t("communeLabel")}</label>
          <select
            value={commune}
            onChange={(e) => {
              onCommune(e.target.value);
            }}
            className={fieldClass}
          >
            <option value="">{t("selectCommune")}</option>
            {communes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>{t("phoneLabel")}</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              onPhone(e.target.value);
            }}
            placeholder="0550 12 34 56"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("deliveryLabel")}
          </p>
          <div className="flex flex-wrap gap-2">
            {deliveryCompanies.map((company) => {
              const active = deliveryOptions.includes(company.slug);
              return (
                <button
                  key={company.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onToggleDelivery(company.slug);
                  }}
                  className={
                    active
                      ? "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-brand-pink bg-brand-pink/10 text-brand-pink text-xs font-semibold"
                      : "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-muted/60 border border-border text-foreground/80 text-xs font-medium hover:bg-muted"
                  }
                >
                  {active && <Check size={13} />}
                  {getLocalizedDeliveryName(company, lang)}
                  {company.base_fee_dzd > 0 ? ` · ${formatDzd(company.base_fee_dzd, lang)}` : ""}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("paymentOptions")}
          </p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_OPTIONS.map((opt) => {
              const active = paymentOptions.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onTogglePayment(opt.id);
                  }}
                  className={
                    active
                      ? "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-brand-pink bg-brand-pink/10 text-brand-pink text-xs font-semibold"
                      : "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-muted/60 border border-border text-foreground/80 text-xs font-medium hover:bg-muted"
                  }
                >
                  {active && <Check size={13} />}
                  {opt[lang]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
