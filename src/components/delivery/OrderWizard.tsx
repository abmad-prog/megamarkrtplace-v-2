import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Handshake, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { ALGERIA_WILAYAS, PAYMENT_OPTIONS, formatDzd } from "@/lib/algeria-locations";
import { getLocalizedDeliveryName } from "@/lib/marketplace";
import {
  createOrder,
  getAdOrderInfo,
  getDeliveryDesks,
  getDeliveryQuote,
  getDeliveryReference,
} from "@/lib/delivery.functions";
import type { AdDeliveryOption } from "@/lib/delivery/types";

interface QuoteOk {
  ok: true;
  deliveryFee: number;
  total: number;
  estimatedDays: number | null;
}

function isQuoteOk(value: { ok: boolean } | undefined): value is QuoteOk {
  return value !== undefined && value.ok;
}

const fieldClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand-pink";

function wilayaCodeFromProfile(value: string | null | undefined): number {
  if (value === null || value === undefined || value === "") {
    return 16;
  }
  const match = ALGERIA_WILAYAS.find(
    (w) => w.name === value || w.nameAr === value || `${w.code} - ${w.name}` === value,
  );
  if (match === undefined) {
    return 16;
  }
  const parsed = Math.trunc(Number(match.code));
  return Number.isFinite(parsed) ? parsed : 16;
}

/**
 * Full-page order form: step 1 fills buyer details, step 2 picks payment and delivery.
 * @param {{ adId: string; embedded?: boolean; onClose?: () => void }} props Order wizard props.
 * @returns The order page body.
 */
export function OrderWizard({
  adId,
  embedded = false,
  onClose,
}: {
  adId: string;
  embedded?: boolean;
  onClose?: () => void;
}): React.JSX.Element {
  const navigate = useNavigate();
  const { lang, t } = useI18n();
  const { userId, profile } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [slug, setSlug] = useState("");
  const [deliveryType, setDeliveryType] = useState<"hand_to_hand" | "home" | "stopdesk">(
    "hand_to_hand",
  );
  const [wilayaCode, setWilayaCode] = useState<number>(wilayaCodeFromProfile(profile?.wilaya));
  const [communeName, setCommuneName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [note, setNote] = useState("");
  const [deskId, setDeskId] = useState("");
  const [deskName, setDeskName] = useState("");
  const [payment, setPayment] = useState("");

  const infoQuery = useQuery({
    queryKey: ["ad-order-info", adId],
    queryFn: () => getAdOrderInfo({ data: { adId } }),
    enabled: userId !== null,
  });
  const info = infoQuery.data ?? null;
  const options = useMemo<Array<AdDeliveryOption>>(() => info?.delivery_options ?? [], [info]);
  const paymentOptions = useMemo(() => {
    const enabled = info?.payment_options ?? [];
    if (enabled.length === 0) {
      return PAYMENT_OPTIONS.map((opt) => opt.id);
    }
    return enabled;
  }, [info]);

  useEffect(() => {
    if (userId === null) {
      return;
    }
    setPhone((current) => (current === "" ? (profile?.phone ?? "") : current));
    setWilayaCode((current) => (current === 16 ? wilayaCodeFromProfile(profile?.wilaya) : current));
  }, [profile?.phone, profile?.wilaya, userId]);

  useEffect(() => {
    const fullName = (profile?.name ?? "").trim();
    if (userId === null || fullName === "") {
      return;
    }
    const parts = fullName.split(/\s+/u);
    setFirstName((current) => (current === "" ? (parts[0] ?? "") : current));
    setLastName((current) => (current === "" ? parts.slice(1).join(" ") : current));
  }, [profile?.name, userId]);

  useEffect(() => {
    if (payment === "" && paymentOptions.length > 0) {
      setPayment(paymentOptions[0] ?? "");
    }
  }, [payment, paymentOptions]);

  useEffect(() => {
    if (options.length === 0) {
      return;
    }
    if (slug === "" || !options.some((opt) => opt.slug === slug)) {
      const first = options[0];
      if (first !== undefined) {
        setSlug(first.slug);
        setDeliveryType(
          first.is_hand_to_hand ? "hand_to_hand" : first.supports_home ? "home" : "stopdesk",
        );
      }
    }
  }, [options, slug]);

  const selected = options.find((opt) => opt.slug === slug) ?? null;
  const needsCourier = selected !== null && !selected.is_hand_to_hand;

  const referenceQuery = useQuery({
    queryKey: ["delivery-reference", wilayaCode],
    queryFn: () => getDeliveryReference({ data: { wilayaCode } }),
    enabled: needsCourier || step === 1,
  });
  const wilayas = useMemo(() => {
    const list = referenceQuery.data?.wilayas ?? [];
    if (list.length > 0) {
      return list;
    }
    return ALGERIA_WILAYAS.map((w) => ({
      code: Math.trunc(Number(w.code)),
      nameFr: w.name,
      nameAr: w.nameAr,
    }));
  }, [referenceQuery.data]);
  const communes = referenceQuery.data?.communes ?? [];
  const wilayaMatch = wilayas.find((w) => w.code === wilayaCode);
  const wilayaText =
    wilayaMatch === undefined ? "" : lang === "ar" ? wilayaMatch.nameAr : wilayaMatch.nameFr;

  const quoteQuery = useQuery({
    queryKey: [
      "delivery-quote",
      adId,
      slug,
      deliveryType,
      wilayaCode,
      deliveryType === "stopdesk" ? "" : communeName,
    ],
    queryFn: () =>
      getDeliveryQuote({
        data: {
          adId,
          companySlug: slug,
          deliveryType: deliveryType === "stopdesk" ? "stopdesk" : "home",
          wilayaCode,
          communeName: communeName === "" ? undefined : communeName,
        },
      }),
    enabled: userId !== null && needsCourier && wilayaCode > 0,
  });

  const desksQuery = useQuery({
    queryKey: ["delivery-desks", adId, slug, wilayaCode],
    queryFn: () => getDeliveryDesks({ data: { adId, companySlug: slug, wilayaCode } }),
    enabled: userId !== null && needsCourier && deliveryType === "stopdesk" && wilayaCode > 0,
  });
  const desks = desksQuery.data?.ok === true ? desksQuery.data.desks : [];

  const quote = isQuoteOk(quoteQuery.data) ? quoteQuery.data : null;
  const fee = needsCourier ? (quote?.deliveryFee ?? 0) : 0;
  const unitPrice = info?.ad_price ?? 0;
  const qty = Math.max(1, Math.min(99, Number(quantity) || 1));
  const total = unitPrice * qty + fee;

  const createMutation = useMutation({
    mutationFn: (): Promise<
      { ok: true; orderId: string } | { ok: false; error: string; orderId?: string }
    > => {
      const paymentOption = PAYMENT_OPTIONS.find((opt) => opt.id === payment);
      return createOrder({
        data: {
          adId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          quantity: qty,
          deliveryCompanySlug: slug,
          deliveryType,
          wilayaCode: wilayaCode > 0 ? wilayaCode : null,
          communeName: communeName.trim() === "" ? null : communeName.trim(),
          address:
            deliveryType === "stopdesk" ? null : address.trim() === "" ? null : address.trim(),
          phone: phone.trim(),
          paymentMethod: paymentOption === undefined ? null : paymentOption[lang],
          note: note.trim() === "" ? null : note.trim(),
          stopDeskId: deliveryType === "stopdesk" ? deskId : null,
          stopDeskName: deliveryType === "stopdesk" ? deskName : null,
        },
      });
    },
    onSuccess: (result) => {
      if (result.ok) {
        toast.success(t("orderSuccess"));
        void navigate({ to: "/orders/$id", params: { id: result.orderId } });
        return;
      }
      if (result.orderId !== undefined) {
        toast.error(result.error);
        void navigate({ to: "/orders/$id", params: { id: result.orderId } });
        return;
      }
      toast.error(result.error);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  if (userId === null) {
    return (
      <div className="max-w-lg mx-auto bg-card border border-border rounded-3xl p-8 text-center space-y-3 shadow-card">
        <p className="text-sm">{t("orderLoginRequired")}</p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-gradient text-primary-foreground text-sm font-semibold"
        >
          {t("login")}
        </Link>
      </div>
    );
  }

  if (info !== null && info.seller_id === userId) {
    return (
      <div className="max-w-lg mx-auto bg-card border border-border rounded-3xl p-8 text-center space-y-3 shadow-card">
        <p className="text-sm">{t("orderOwnListing")}</p>
        {embedded ? (
          <button
            type="button"
            onClick={() => {
              onClose?.();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border text-sm font-semibold"
          >
            {t("orderBack")}
          </button>
        ) : (
          <Link
            to="/ads/$id"
            params={{ id: adId }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border text-sm font-semibold"
          >
            {t("orderBack")}
          </Link>
        )}
      </div>
    );
  }

  const goNext = (): void => {
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      toast.error(t("orderInvalidName"));
      return;
    }
    if (!/^0[567]\d{8}$/u.test(phone.trim())) {
      toast.error(t("orderInvalidPhone"));
      return;
    }
    if (needsCourier && communeName === "") {
      toast.error(t("orderSelectCommune"));
      return;
    }
    setStep(2);
  };

  const submit = (): void => {
    if (slug === "") {
      return;
    }
    if (needsCourier && quoteQuery.data?.ok !== true) {
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("orderFormTitle")}</h1>
          {info !== null && <p className="text-sm text-muted-foreground mt-1">{info.ad_title}</p>}
        </div>
        {embedded ? (
          <button
            type="button"
            onClick={() => {
              onClose?.();
            }}
            aria-label={t("orderCancel")}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <X size={14} /> {t("orderCancel")}
          </button>
        ) : (
          <Link
            to="/ads/$id"
            params={{ id: adId }}
            aria-label={t("orderCancel")}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <X size={14} /> {t("orderCancel")}
          </Link>
        )}
      </div>

      <ol className="flex items-center gap-2 text-xs font-semibold">
        <li
          className={
            step === 1
              ? "flex-1 rounded-xl border border-brand-pink bg-brand-pink/10 px-3 py-2 text-brand-pink"
              : "flex-1 rounded-xl border border-border bg-card px-3 py-2 text-muted-foreground"
          }
        >
          1. {t("orderStep1Title")}
        </li>
        <li
          className={
            step === 2
              ? "flex-1 rounded-xl border border-brand-pink bg-brand-pink/10 px-3 py-2 text-brand-pink"
              : "flex-1 rounded-xl border border-border bg-card px-3 py-2 text-muted-foreground"
          }
        >
          2. {t("orderStep2Title")}
        </li>
      </ol>

      <div className="bg-card w-full rounded-2xl border border-border p-4 sm:p-5 space-y-4 shadow-card">
        {infoQuery.isLoading ? (
          <div className="h-48 rounded-2xl bg-muted animate-pulse" />
        ) : options.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("orderNoOptions")}</p>
        ) : step === 1 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="font-medium">{t("orderFirstName")}</span>
                <input
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                  }}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">{t("orderLastName")}</span>
                <input
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                  }}
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="font-medium">{t("orderQuantity")}</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                  }}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">{t("orderPhone")}</span>
                <input
                  type="tel"
                  value={phone}
                  placeholder="0550123456"
                  onChange={(e) => {
                    setPhone(e.target.value);
                  }}
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="font-medium">{t("orderWilaya")}</span>
                <select
                  value={wilayaCode}
                  onChange={(e) => {
                    setWilayaCode(Number(e.target.value));
                    setCommuneName("");
                    setDeskId("");
                    setDeskName("");
                  }}
                  className={fieldClass}
                >
                  {wilayas.map((w) => (
                    <option key={w.code} value={w.code}>
                      {String(w.code).padStart(2, "0")} - {lang === "ar" ? w.nameAr : w.nameFr}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="font-medium">{t("orderCommune")}</span>
                <select
                  value={communeName}
                  onChange={(e) => {
                    setCommuneName(e.target.value);
                  }}
                  className={fieldClass}
                >
                  <option value="">{t("orderSelectCommune")}</option>
                  {communes.map((c) => (
                    <option key={c.nameFr} value={c.nameFr}>
                      {lang === "ar" && c.nameAr !== "" ? c.nameAr : c.nameFr}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm">
              <span className="font-medium">{t("orderAddress")}</span>
              <input
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                }}
                className={fieldClass}
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium">{t("orderNote")}</span>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                }}
                className={fieldClass}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              {embedded ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                  }}
                  className="px-4 py-2 rounded-xl border border-border text-sm font-semibold"
                >
                  {t("orderCancel")}
                </button>
              ) : (
                <Link
                  to="/ads/$id"
                  params={{ id: adId }}
                  className="px-4 py-2 rounded-xl border border-border text-sm font-semibold"
                >
                  {t("orderCancel")}
                </Link>
              )}
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold inline-flex items-center gap-1.5"
              >
                {t("orderNext")} <ArrowRight size={15} className="rtl:rotate-180" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1.5">
              <p className="text-sm font-bold">{t("orderSummary")}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                <div>
                  <dt className="text-muted-foreground">{t("orderFirstName")}</dt>
                  <dd className="font-semibold">
                    {firstName.trim()} {lastName.trim()}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderPhone")}</dt>
                  <dd className="font-semibold">{phone.trim()}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderQuantity")}</dt>
                  <dd className="font-semibold">{qty}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderWilaya")}</dt>
                  <dd className="font-semibold">{wilayaText}</dd>
                </div>
                {communeName.trim() !== "" && (
                  <div>
                    <dt className="text-muted-foreground">{t("orderCommune")}</dt>
                    <dd className="font-semibold">{communeName}</dd>
                  </div>
                )}
              </dl>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("orderPaymentMethod")}</legend>
              {paymentOptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("orderNoPayment")}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {paymentOptions.map((id) => {
                    const option = PAYMENT_OPTIONS.find((opt) => opt.id === id);
                    const active = payment === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPayment(id);
                        }}
                        className={
                          active
                            ? "rounded-xl border border-brand-pink bg-brand-pink/10 px-3 py-2 text-sm font-semibold text-brand-pink text-start"
                            : "rounded-xl border border-border bg-background px-3 py-2 text-sm hover:bg-muted text-start"
                        }
                      >
                        {option === undefined ? id : option[lang]}
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("orderSelectCompany")}</legend>
              <div className="grid gap-2">
                {options.map((opt) => {
                  const active = opt.slug === slug;
                  return (
                    <button
                      key={opt.slug}
                      type="button"
                      onClick={() => {
                        setSlug(opt.slug);
                        setDeliveryType(
                          opt.is_hand_to_hand
                            ? "hand_to_hand"
                            : opt.supports_home
                              ? "home"
                              : "stopdesk",
                        );
                        setDeskId("");
                        setDeskName("");
                      }}
                      className={
                        active
                          ? "w-full text-start rounded-xl border border-brand-pink bg-brand-pink/10 px-3 py-2.5 text-sm font-semibold text-brand-pink"
                          : "w-full text-start rounded-xl border border-border bg-background px-3 py-2.5 text-sm hover:bg-muted"
                      }
                    >
                      <span className="inline-flex items-center gap-2">
                        {opt.is_hand_to_hand ? <Handshake size={15} /> : <Truck size={15} />}
                        {opt.is_hand_to_hand
                          ? t("orderHandToHand")
                          : getLocalizedDeliveryName(opt, lang)}
                      </span>
                      {!opt.is_hand_to_hand && opt.base_fee_dzd > 0 && (
                        <span className="block text-[11px] font-normal text-muted-foreground">
                          {t("orderFeeFrom")} {formatDzd(opt.base_fee_dzd, lang)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {needsCourier && selected !== null && (
              <>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!selected.supports_home}
                    onClick={() => {
                      setDeliveryType("home");
                    }}
                    className={
                      deliveryType === "home"
                        ? "px-3 py-1.5 rounded-full bg-brand-pink text-primary-foreground text-xs font-semibold disabled:opacity-40"
                        : "px-3 py-1.5 rounded-full border border-border text-xs font-medium disabled:opacity-40"
                    }
                  >
                    {t("orderHomeDelivery")}
                  </button>
                  <button
                    type="button"
                    disabled={!selected.supports_stop_desk}
                    onClick={() => {
                      setDeliveryType("stopdesk");
                    }}
                    className={
                      deliveryType === "stopdesk"
                        ? "px-3 py-1.5 rounded-full bg-brand-pink text-primary-foreground text-xs font-semibold disabled:opacity-40"
                        : "px-3 py-1.5 rounded-full border border-border text-xs font-medium disabled:opacity-40"
                    }
                  >
                    {t("orderStopDesk")}
                  </button>
                </div>

                {deliveryType === "stopdesk" && (
                  <label className="block text-sm">
                    <span className="font-medium">{t("orderSelectDesk")}</span>
                    <select
                      value={deskId}
                      onChange={(e) => {
                        const picked = desks.find((desk) => desk.id === e.target.value);
                        setDeskId(e.target.value);
                        setDeskName(picked?.name ?? "");
                        if (picked?.communeName !== null && picked?.communeName !== undefined) {
                          setCommuneName(picked.communeName);
                        }
                      }}
                      className={fieldClass}
                    >
                      <option value="">{t("orderSelectDesk")}</option>
                      {desks.map((desk) => (
                        <option key={desk.id} value={desk.id}>
                          {desk.name}
                          {desk.address === null || desk.address === "" ? "" : ` — ${desk.address}`}
                        </option>
                      ))}
                    </select>
                    {desksQuery.data?.ok === false && (
                      <span className="mt-1 block text-[11px] text-status-error">
                        {t("orderDeskUnsupported")}
                      </span>
                    )}
                  </label>
                )}

                <div className="rounded-xl bg-muted/50 border border-border px-3 py-2.5 text-xs space-y-1">
                  {quoteQuery.isFetching ? (
                    <p className="text-muted-foreground">{t("orderFeePending")}</p>
                  ) : quoteQuery.data?.ok === false ? (
                    <p className="text-status-error">{quoteQuery.data.error}</p>
                  ) : quote === null ? null : (
                    <>
                      <p>
                        {t("orderDeliveryFee")}:{" "}
                        <span className="font-semibold">{formatDzd(fee, lang)}</span>
                      </p>
                      {quote.estimatedDays !== null && (
                        <p>
                          {t("orderEstimatedDays")}:{" "}
                          <span className="font-semibold">{quote.estimatedDays}</span>
                        </p>
                      )}
                    </>
                  )}
                </div>
              </>
            )}

            <div className="rounded-xl border border-border bg-background px-3 py-2.5 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{t("orderTotal")}</span>
              <span className="font-extrabold text-brand-pink">{formatDzd(total, lang)}</span>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                }}
                className="px-4 py-2 rounded-xl border border-border text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <ArrowLeft size={15} className="rtl:rotate-180" /> {t("orderBack")}
              </button>
              <button
                type="button"
                disabled={
                  createMutation.isPending ||
                  slug === "" ||
                  (needsCourier &&
                    (quoteQuery.data?.ok !== true ||
                      (deliveryType === "stopdesk" && deskId === "")))
                }
                onClick={submit}
                className="px-5 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check size={15} />
                {createMutation.isPending ? t("orderSubmitting") : t("orderSubmit")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
