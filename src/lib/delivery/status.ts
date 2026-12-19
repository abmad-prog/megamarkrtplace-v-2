export type OrderStatus =
  "new" | "confirmed" | "in_transit" | "delivered" | "returned" | "cancelled";

export const ORDER_STATUSES: ReadonlyArray<OrderStatus> = [
  "new",
  "confirmed",
  "in_transit",
  "delivered",
  "returned",
  "cancelled",
];

export function mapCourierStatus(courierStatus: string): OrderStatus {
  switch (courierStatus) {
    case "created":
    case "pending_pickup":
      return "new";
    case "delivered":
      return "delivered";
    case "returned":
    case "return_in_transit":
      return "returned";
    case "cancelled":
    case "lost":
      return "cancelled";
    default:
      return "in_transit";
  }
}

export function parseOrderStatus(value: string): OrderStatus {
  switch (value) {
    case "confirmed":
      return "confirmed";
    case "in_transit":
      return "in_transit";
    case "delivered":
      return "delivered";
    case "returned":
      return "returned";
    case "cancelled":
      return "cancelled";
    default:
      return "new";
  }
}

export function isTerminalStatus(status: string): boolean {
  return status === "delivered" || status === "returned" || status === "cancelled";
}

export type SellerOrderAction = "confirmed" | "in_transit" | "delivered" | "cancelled";

export const HAND_TO_HAND_FLOW: Readonly<Record<OrderStatus, ReadonlyArray<SellerOrderAction>>> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["in_transit", "cancelled"],
  in_transit: ["delivered", "cancelled"],
  delivered: [],
  returned: [],
  cancelled: [],
};

export function statusLabelKey(
  status: string,
):
  | "orderStatusNew"
  | "orderStatusConfirmed"
  | "orderStatusInTransit"
  | "orderStatusDelivered"
  | "orderStatusReturned"
  | "orderStatusCancelled" {
  switch (status) {
    case "confirmed":
      return "orderStatusConfirmed";
    case "in_transit":
      return "orderStatusInTransit";
    case "delivered":
      return "orderStatusDelivered";
    case "returned":
      return "orderStatusReturned";
    case "cancelled":
      return "orderStatusCancelled";
    default:
      return "orderStatusNew";
  }
}

/**
 * Builds the short public order number shown to buyers and sellers.
 * @param id Order UUID.
 * @returns A stable code such as MG-1025.
 */
export function orderNumber(id: string): string {
  const compact = id.replaceAll(/[^0-9a-f]/giu, "");
  if (compact.length === 0) {
    return "MG-0000";
  }
  const parsed = Number.parseInt(compact.slice(-6), 16);
  const code = Number.isFinite(parsed) ? (parsed % 9000) + 1000 : 1000;
  return `MG-${String(code)}`;
}

export interface OrderStageInput {
  status: OrderStatus;
  shipment: { raw_status: string | null } | null;
}

/**
 * Maps an order and its courier raw status to the visible 5-step timeline.
 * @param order Order status and shipment row.
 * @returns Stage index from 0 (confirmed) to 4 (delivered).
 */
export function orderStage(order: OrderStageInput): number {
  switch (order.status) {
    case "delivered":
      return 4;
    case "confirmed":
      return 1;
    case "in_transit": {
      const raw = order.shipment?.raw_status ?? "";
      if (
        raw === "created" ||
        raw === "pending_pickup" ||
        raw === "picked_up" ||
        raw === "at_hub"
      ) {
        return 2;
      }
      return 3;
    }
    case "new":
    case "returned":
    case "cancelled":
      return 0;
  }
  return 0;
}
