import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";
import { OrderStatusBadge, OrderStatusTracker } from "@/components/delivery/OrderStatusTracker";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import { formatDzd, getWilayaLabel } from "@/lib/algeria-locations";
import { deliveryDb } from "@/lib/delivery/client";
import { getOrder, listOrders, updateOrderStatus } from "@/lib/delivery.functions";
import { HAND_TO_HAND_FLOW, orderNumber } from "@/lib/delivery/status";
import type { OrderStatus, SellerOrderAction } from "@/lib/delivery/status";
import type { OrderView } from "@/lib/delivery/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/orders")({
  head: () => ({
    meta: [{ title: "Order tracking — MEGA Marketplace" }],
  }),
  component: SellerTrackingPage,
});

function statusFilterLabel(status: string, t: (key: TranslationKey) => string): string {
  switch (status) {
    case "new":
      return t("orderStatusNew");
    case "confirmed":
      return t("orderStatusConfirmed");
    case "in_transit":
      return t("orderStatusInTransit");
    case "delivered":
      return t("orderStatusDelivered");
    case "returned":
      return t("orderStatusReturned");
    case "cancelled":
      return t("orderStatusCancelled");
    default:
      return t("ordersFilterAll");
  }
}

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

function nextActions(status: OrderStatus): ReadonlyArray<SellerOrderAction> {
  return HAND_TO_HAND_FLOW[status];
}

function SellerTrackingPage(): React.JSX.Element {
  const { userId } = useAuth();
  const { lang, t } = useI18n();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ["orders", "seller", statusFilter],
    queryFn: () => listOrders({ data: { role: "seller", status: statusFilter } }),
    enabled: userId !== null,
    refetchInterval: 60_000,
  });

  const orders = useMemo(() => listQuery.data ?? [], [listQuery.data]);

  useEffect(() => {
    if (userId === null) {
      return () => {};
    }
    const channel = deliveryDb()
      .channel(`seller-orders-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `seller_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["orders"] });
          void queryClient.invalidateQueries({ queryKey: ["order"] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shipments", filter: `seller_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["orders"] });
          void queryClient.invalidateQueries({ queryKey: ["order"] });
        },
      )
      .subscribe();
    return () => {
      void deliveryDb().removeChannel(channel);
    };
  }, [queryClient, userId]);

  const filtered = orders.filter((order) => {
    const term = search.trim().toLowerCase();
    if (term === "") {
      return true;
    }
    return (
      order.id.toLowerCase().includes(term) ||
      order.ad_title.toLowerCase().includes(term) ||
      order.buyer_name.toLowerCase().includes(term) ||
      `${order.buyer_first_name ?? ""} ${order.buyer_last_name ?? ""}`
        .toLowerCase()
        .includes(term) ||
      order.phone.includes(term) ||
      (order.tracking_number ?? "").toLowerCase().includes(term)
    );
  });

  const activeId = selectedId ?? filtered[0]?.id ?? null;

  const selectedQuery = useQuery({
    queryKey: ["order", activeId],
    queryFn: () => getOrder({ data: { orderId: activeId ?? "" } }),
    enabled: activeId !== null,
    refetchInterval: 60_000,
  });
  const selected =
    selectedQuery.data ??
    (activeId === null ? null : (orders.find((order) => order.id === activeId) ?? null));

  const statusMutation = useMutation({
    mutationFn: (input: {
      orderId: string;
      status: "confirmed" | "in_transit" | "delivered" | "cancelled";
    }) => updateOrderStatus({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["order"] });
    },
  });

  const renderActions = (order: OrderView): React.JSX.Element | null => {
    if (order.delivery_type !== "hand_to_hand") {
      return null;
    }
    return (
      <div className="flex flex-wrap gap-2">
        {nextActions(order.status).map((next) => (
          <button
            key={next}
            type="button"
            disabled={statusMutation.isPending}
            onClick={() => {
              statusMutation.mutate({ orderId: order.id, status: next });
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
    );
  };

  return (
    <DashboardShell wide>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("navOrderTracking")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("ordersSellerSubtitle")}</p>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-56">
            <Search
              size={15}
              className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder={t("ordersSearch")}
              className="w-full rounded-xl border border-border bg-card ps-9 pe-3 py-2 text-sm outline-none focus:border-brand-pink"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
            }}
            className="rounded-xl border border-border bg-card px-3 py-2 text-sm"
          >
            {["all", "new", "confirmed", "in_transit", "delivered", "returned", "cancelled"].map(
              (status) => (
                <option key={status} value={status}>
                  {statusFilterLabel(status, t)}
                </option>
              ),
            )}
          </select>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-4 items-start">
          <div className="space-y-3">
            {listQuery.isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-20 rounded-2xl bg-muted animate-pulse" />
              ))
            ) : filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("ordersEmpty")}</p>
            ) : (
              filtered.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(order.id);
                  }}
                  className={cn(
                    "w-full text-start bg-card border rounded-2xl p-3 flex items-center gap-2.5 hover:border-brand-pink transition-colors",
                    activeId === order.id ? "border-brand-pink" : "border-border",
                  )}
                >
                  <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0">
                    {order.ad_image !== null && (
                      <img src={order.ad_image} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{order.ad_title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {[order.buyer_first_name ?? "", order.buyer_last_name ?? ""]
                        .join(" ")
                        .trim() || order.buyer_name}{" "}
                      · {order.phone}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      #{orderNumber(order.id)} · {formatDzd(order.cod_total_dzd, lang)}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </button>
              ))
            )}
          </div>

          <div className="lg:sticky lg:top-4 space-y-4">
            {selected === null ? (
              <p className="text-sm text-muted-foreground">{t("ordersDetails")}</p>
            ) : (
              <>
                <div className="rounded-2xl border border-border bg-card p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold">
                      #{orderNumber(selected.id)} · {selected.ad_title}
                    </h2>
                    <OrderStatusBadge status={selected.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("orderQuantity")}: {selected.quantity} · {t("orderTotal")}:{" "}
                    {formatDzd(selected.cod_total_dzd, lang)} ({t("orderDeliveryFee")}:{" "}
                    {formatDzd(selected.delivery_fee_dzd, lang)})
                  </p>
                  <p className="text-xs">
                    {[selected.buyer_first_name ?? "", selected.buyer_last_name ?? ""]
                      .join(" ")
                      .trim() || selected.buyer_name}{" "}
                    · {selected.phone}
                  </p>
                  {selected.wilaya_code !== null && (
                    <p className="text-xs text-muted-foreground">
                      {t("orderWilaya")}: {getWilayaLabel(selected.wilaya_code, lang)}
                      {selected.commune_name === null ? "" : ` · ${selected.commune_name}`}
                    </p>
                  )}
                  {selected.address !== null && selected.address !== "" && (
                    <p className="text-xs text-muted-foreground">{selected.address}</p>
                  )}
                  {selected.note !== null && selected.note !== "" && (
                    <p className="text-xs text-muted-foreground">
                      {t("orderNote")}: {selected.note}
                    </p>
                  )}
                  {renderActions(selected)}
                </div>
                <OrderStatusTracker order={selected} />
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
