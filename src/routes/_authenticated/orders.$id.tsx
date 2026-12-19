import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";
import { OrderStatusBadge, OrderStatusTracker } from "@/components/delivery/OrderStatusTracker";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { formatDzd, getWilayaLabel } from "@/lib/algeria-locations";
import { deliveryDb } from "@/lib/delivery/client";
import { getOrder, syncOrderTracking, updateOrderStatus } from "@/lib/delivery.functions";
import { HAND_TO_HAND_FLOW, orderNumber } from "@/lib/delivery/status";
import type { SellerOrderAction } from "@/lib/delivery/status";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/orders/$id")({
  head: () => ({
    meta: [{ title: "Order — MEGA Marketplace" }],
  }),
  component: OrderDetailPage,
});

function actionLabel(status: SellerOrderAction, t: (key: TranslationKey) => string): string {
  switch (status) {
    case "confirmed":
      return t("ordersMarkConfirmed");
    case "in_transit":
      return t("ordersMarkInTransit");
    case "delivered":
      return t("ordersMarkDelivered");
    case "cancelled":
      return t("ordersCancelOrder");
    default:
      return "";
  }
}

function OrderDetailPage(): React.JSX.Element {
  const { id } = Route.useParams();
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();

  const orderQuery = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrder({ data: { orderId: id } }),
    enabled: userId !== null,
  });
  const order = orderQuery.data ?? null;

  useEffect(() => {
    if (userId === null) {
      return () => {};
    }
    const db = deliveryDb();
    const channel = db
      .channel(`order-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["order", id] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shipments", filter: `order_id=eq.${id}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["order", id] });
        },
      )
      .subscribe();
    return () => {
      void db.removeChannel(channel);
    };
  }, [id, queryClient, userId]);

  const statusMutation = useMutation({
    mutationFn: (next: "confirmed" | "in_transit" | "delivered" | "cancelled") =>
      updateOrderStatus({ data: { orderId: id, status: next } }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["order", id] });
    },
  });
  const syncMutation = useMutation({
    mutationFn: () => syncOrderTracking({ data: { orderId: id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["order", id] });
    },
  });

  const isSeller = order !== null && order.seller_id === userId;

  return (
    <DashboardShell wide>
      <div className="space-y-5 max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={isSeller ? "/dashboard/orders" : "/orders"}
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-brand-pink"
          >
            <ArrowLeft size={17} /> {t("orderBackToOrders")}
          </Link>
          {order !== null && <OrderStatusBadge status={order.status} />}
        </div>

        {orderQuery.isLoading ? (
          <div className="h-64 rounded-3xl bg-muted animate-pulse" />
        ) : order === null ? (
          <p className="text-sm text-muted-foreground">{t("ordersEmpty")}</p>
        ) : (
          <>
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-card">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-muted overflow-hidden shrink-0">
                  {order.ad_image !== null && (
                    <img src={order.ad_image} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-extrabold truncate">{order.ad_title}</h1>
                  <p className="text-xs text-muted-foreground">
                    #{orderNumber(order.id)} · {order.seller_name}
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">{t("orderQuantity")}</dt>
                  <dd className="font-semibold">{order.quantity}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderTotal")}</dt>
                  <dd className="font-semibold text-brand-pink">
                    {formatDzd(order.cod_total_dzd, lang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderDeliveryFee")}</dt>
                  <dd className="font-semibold">{formatDzd(order.delivery_fee_dzd, lang)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("orderPhone")}</dt>
                  <dd className="font-semibold">{order.phone}</dd>
                </div>
                {order.wilaya_code !== null && (
                  <div>
                    <dt className="text-muted-foreground">{t("orderWilaya")}</dt>
                    <dd className="font-semibold">{getWilayaLabel(order.wilaya_code, lang)}</dd>
                  </div>
                )}
                {order.commune_name !== null && order.commune_name !== "" && (
                  <div>
                    <dt className="text-muted-foreground">{t("orderCommune")}</dt>
                    <dd className="font-semibold">{order.commune_name}</dd>
                  </div>
                )}
              </dl>
              {order.address !== null && order.address !== "" && (
                <p className="text-xs text-muted-foreground">
                  {t("orderAddress")}: {order.address}
                </p>
              )}
              {order.note !== null && order.note !== "" && (
                <p className="text-xs text-muted-foreground">
                  {t("orderNote")}: {order.note}
                </p>
              )}
            </div>

            <OrderStatusTracker order={order} />

            {order.delivery_type !== "hand_to_hand" && (
              <button
                type="button"
                disabled={syncMutation.isPending}
                onClick={() => {
                  syncMutation.mutate();
                }}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-50"
              >
                <RefreshCw size={14} className={syncMutation.isPending ? "animate-spin" : ""} />
                {t("ordersSyncTracking")}
              </button>
            )}

            {isSeller && order.delivery_type === "hand_to_hand" && (
              <div className="flex flex-wrap gap-2">
                {(HAND_TO_HAND_FLOW[order.status] ?? []).map((next) => (
                  <button
                    key={next}
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() => {
                      statusMutation.mutate(next);
                    }}
                    className={cn(
                      "rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50",
                      next === "cancelled"
                        ? "border border-status-error text-status-error hover:bg-status-error/10"
                        : "bg-brand-gradient text-primary-foreground",
                    )}
                  >
                    {actionLabel(next, t)}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}
