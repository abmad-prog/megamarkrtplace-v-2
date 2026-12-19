import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { OrderStatusBadge } from "@/components/delivery/OrderStatusTracker";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { formatDzd } from "@/lib/algeria-locations";
import { deliveryDb } from "@/lib/delivery/client";
import { listOrders } from "@/lib/delivery.functions";
import { orderNumber, orderStage } from "@/lib/delivery/status";
import type { OrderView } from "@/lib/delivery/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/orders/")({
  head: () => ({
    meta: [{ title: "My orders — MEGA Marketplace" }],
  }),
  component: BuyerOrdersPage,
});

const STAGE_TITLES: ReadonlyArray<TranslationKey> = [
  "orderStage1Title",
  "orderStage2Title",
  "orderStage3Title",
  "orderStage4Title",
  "orderStage5Title",
];

function formatOrderDate(value: string, lang: "en" | "fr" | "ar"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function OrderStageDots({ order }: { order: OrderView }): React.JSX.Element {
  const { t } = useI18n();
  const active = orderStage(order);
  const failed = order.status === "cancelled" || order.status === "returned";
  const delivered = order.status === "delivered";
  return (
    <ol className="flex items-center" aria-label={t("ordersColStages")}>
      {STAGE_TITLES.map((title, index) => {
        const done = !failed && (index < active || (index === active && delivered));
        const current = !failed && index === active && !delivered;
        return (
          <li key={title} className="flex items-center">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-0.5 w-5 sm:w-7",
                  !failed && index <= active ? "bg-brand-pink" : "bg-border",
                )}
              />
            )}
            <span
              title={t(title)}
              className={cn(
                "block h-2.5 w-2.5 rounded-full border-2",
                failed
                  ? "border-border bg-muted"
                  : done
                    ? "border-brand-pink bg-brand-pink"
                    : current
                      ? "border-brand-pink bg-brand-pink ring-2 ring-brand-pink/20"
                      : "border-border bg-card",
              )}
            />
          </li>
        );
      })}
    </ol>
  );
}

function BuyerOrdersPage(): React.JSX.Element {
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ["orders", "buyer"],
    queryFn: () => listOrders({ data: { role: "buyer", status: "all" } }),
    enabled: userId !== null,
  });

  useEffect(() => {
    if (userId === null) {
      return () => {};
    }
    const channel = deliveryDb()
      .channel(`buyer-orders-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `buyer_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["orders", "buyer"] });
        },
      )
      .subscribe();
    return () => {
      void deliveryDb().removeChannel(channel);
    };
  }, [queryClient, userId]);

  const orders = ordersQuery.data ?? [];

  return (
    <DashboardShell wide>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("navMyOrders")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("ordersBuyerSubtitle")}</p>
        </div>
        {ordersQuery.isLoading ? (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-12 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-border bg-card p-10 text-center space-y-2">
            <PackageSearch size={32} className="mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t("ordersEmpty")}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t("ordersColOrder")}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t("ordersColStages")}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t("ordersColStatus")}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t("orderPlacedAt")}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t("orderSummary")}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t("ordersCourier")}</th>
                    <th className="px-4 py-3 text-end font-semibold">
                      <span className="sr-only">{t("orderViewDetails")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 align-middle">
                        <p className="text-xs font-bold text-brand-pink whitespace-nowrap">
                          #{orderNumber(order.id)}
                        </p>
                        {order.tracking_number !== null && order.tracking_number !== "" && (
                          <p className="mt-0.5 text-[11px] font-mono text-muted-foreground">
                            {order.tracking_number}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <OrderStageDots order={order} />
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 align-middle text-xs text-muted-foreground whitespace-nowrap">
                        {formatOrderDate(order.created_at, lang)}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
                          <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                            {order.ad_image !== null && (
                              <img
                                src={order.ad_image}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{order.ad_title}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {order.seller_name} · {formatDzd(order.cod_total_dzd, lang)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-middle text-xs text-muted-foreground whitespace-nowrap">
                        {order.delivery_type === "hand_to_hand"
                          ? t("orderHandToHand")
                          : order.delivery_company_name}
                      </td>
                      <td className="px-4 py-3 align-middle text-end">
                        <Link
                          to="/orders/$id"
                          params={{ id: order.id }}
                          aria-label={t("orderViewDetails")}
                          title={t("orderViewDetails")}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-brand-pink hover:bg-secondary transition-colors"
                        >
                          <ArrowLeft size={15} className="rtl:rotate-180" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
