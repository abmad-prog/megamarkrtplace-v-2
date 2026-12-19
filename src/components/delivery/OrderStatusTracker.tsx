import { Link } from "@tanstack/react-router";
import { Check, MapPin, Package, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import type { OrderStatus } from "@/lib/delivery/status";
import { orderNumber, orderStage } from "@/lib/delivery/status";
import type { OrderView } from "@/lib/delivery/types";
import { formatDzd, getWilayaLabel } from "@/lib/algeria-locations";
import { cn } from "@/lib/utils";

interface StageCopy {
  title: TranslationKey;
  desc: TranslationKey;
}

const STAGES: ReadonlyArray<StageCopy> = [
  { title: "orderStage1Title", desc: "orderStage1Desc" },
  { title: "orderStage2Title", desc: "orderStage2Desc" },
  { title: "orderStage3Title", desc: "orderStage3Desc" },
  { title: "orderStage4Title", desc: "orderStage4Desc" },
  { title: "orderStage5Title", desc: "orderStage5Desc" },
];

const STATUS_LABEL_KEY: Readonly<Record<OrderStatus, TranslationKey>> = {
  new: "orderStatusNew",
  confirmed: "orderStatusConfirmed",
  in_transit: "orderStatusInTransit",
  delivered: "orderStatusDelivered",
  returned: "orderStatusReturned",
  cancelled: "orderStatusCancelled",
};

function statusLabel(status: OrderStatus, t: (key: TranslationKey) => string): string {
  return t(STATUS_LABEL_KEY[status]);
}

const STATUS_CLASS: Readonly<Record<OrderStatus, string>> = {
  new: "bg-secondary text-secondary-foreground",
  confirmed: "bg-brand-pink/10 text-brand-pink",
  in_transit: "bg-status-info/10 text-status-info",
  delivered: "bg-status-success/10 text-status-success",
  returned: "bg-muted text-muted-foreground",
  cancelled: "bg-status-error/10 text-status-error",
};

/**
 * Small colored pill with the order status.
 * @param {{ status: OrderStatus }} props Badge props.
 * @returns The status badge.
 */
export function OrderStatusBadge({ status }: { status: OrderStatus }): React.JSX.Element {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        STATUS_CLASS[status],
      )}
    >
      {statusLabel(status, t)}
    </span>
  );
}

/**
 * Order tracking card with the 5 automatic stages, company and tracking number.
 * @param {{ order: OrderView; compact?: boolean }} props Tracking card props.
 * @returns The tracking card.
 */
export function OrderStatusTracker({
  order,
  compact = false,
}: {
  order: OrderView;
  compact?: boolean;
}): React.JSX.Element {
  const { lang, t } = useI18n();
  const active = orderStage(order);
  const failed = order.status === "cancelled" || order.status === "returned";
  const isDelivered = order.status === "delivered";
  const wilayaLabel = getWilayaLabel(order.wilaya_code, lang);
  const communeLabel = order.commune_name ?? "";
  const companyName =
    order.delivery_type === "hand_to_hand" ? t("orderHandToHand") : order.delivery_company_name;
  const badgeTitle: TranslationKey =
    order.status === "in_transit"
      ? (STAGES[active]?.title ?? "orderStatusInTransit")
      : order.status === "new"
        ? "orderStatusNew"
        : order.status === "confirmed"
          ? "orderStatusConfirmed"
          : order.status === "delivered"
            ? "orderStatusDelivered"
            : order.status === "returned"
              ? "orderStatusReturned"
              : "orderStatusCancelled";

  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card space-y-4",
        compact ? "p-4" : "p-4 sm:p-5 shadow-card",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold inline-flex items-center gap-2">
          <Package size={16} className="text-brand-pink" />
          {orderNumber(order.id)}
        </h3>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            STATUS_CLASS[order.status],
          )}
        >
          {t(badgeTitle)}
        </span>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
        <div className="w-14 h-14 rounded-lg bg-muted overflow-hidden shrink-0 flex items-center justify-center">
          {order.ad_image === null ? (
            <Package size={20} className="text-muted-foreground" />
          ) : (
            <img src={order.ad_image} alt="" className="w-full h-full object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold truncate">{order.ad_title}</p>
          <p className="text-xs text-muted-foreground">
            {t("orderQuantity")}: {order.quantity} · {formatDzd(order.unit_price_dzd, lang)}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {t("orderSellerLabel")}: {order.seller_name}
          </p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-bold mb-3">{t("orderStagesTitle")}</h4>
        <ol className="space-y-0">
          {STAGES.map((stage, index) => {
            const done = index < active || (index === active && isDelivered && !failed);
            const current = index === active && !isDelivered && !failed;
            return (
              <li key={stage.title} className="flex gap-3 relative pb-4 last:pb-0">
                {index < STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute start-[13px] top-7 bottom-0 w-0.5",
                      done ? "bg-brand-pink" : "bg-border",
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold",
                    done
                      ? "border-brand-pink bg-brand-pink text-primary-foreground"
                      : current
                        ? "border-brand-pink bg-brand-pink/10 text-brand-pink"
                        : "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check size={13} /> : index + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p
                    className={cn(
                      "text-sm font-semibold leading-tight",
                      done || current ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {t(stage.title)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{t(stage.desc)}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {failed && (
          <p className="mt-2 rounded-xl bg-status-error/10 px-3 py-2 text-xs font-medium text-status-error">
            {statusLabel(order.status, t)}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground border-t border-border pt-3">
        {wilayaLabel !== "" && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={13} className="text-brand-pink" />
            {t("orderWilaya")}: <span className="text-foreground font-medium">{wilayaLabel}</span>
          </span>
        )}
        {communeLabel !== "" && (
          <span>
            {t("orderCommune")}: <span className="text-foreground font-medium">{communeLabel}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Truck size={13} className="text-brand-pink" />
          {t("ordersCourier")}: <span className="text-foreground font-medium">{companyName}</span>
        </span>
        {order.tracking_number !== null && order.tracking_number !== "" && (
          <span>
            {t("ordersTrackingNumber")}:{" "}
            <span className="font-mono text-foreground font-semibold">{order.tracking_number}</span>
          </span>
        )}
      </div>

      {compact && (
        <Link
          to="/orders/$id"
          params={{ id: order.id }}
          className="block text-center rounded-xl border border-border py-2 text-xs font-semibold text-brand-pink hover:bg-secondary"
        >
          {t("orderViewDetails")}
        </Link>
      )}
    </section>
  );
}
