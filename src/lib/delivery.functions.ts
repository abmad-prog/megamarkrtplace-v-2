import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ALGERIA_WILAYAS } from "@/lib/algeria-locations";
import { decryptCredentials, encryptCredentials } from "@/lib/delivery/crypto.server";
import { deliveryAdmin } from "@/lib/delivery/db.server";
import {
  DzshipError,
  createParcel,
  getRates,
  testCredentials,
  track,
} from "@/lib/delivery/dzship.server";
import {
  getCommunesCached,
  getCouriersCached,
  getDesksCached,
  getWilayasCached,
} from "@/lib/delivery/reference.server";
import {
  HAND_TO_HAND_FLOW,
  isTerminalStatus,
  mapCourierStatus,
  orderNumber,
  parseOrderStatus,
} from "@/lib/delivery/status";
import type { OrderStatus } from "@/lib/delivery/status";
import type { Json } from "@/integrations/supabase/types";
import type {
  AdDeliveryOption,
  AdOrderInfo,
  AdminSellerDeliveryRow,
  DeliveryReference,
  OrderView,
  SellerDeliveryCompanyView,
  ShipmentEvent,
  ShipmentView,
} from "@/lib/delivery/types";

type Row = Record<string, Json>;

const rowSchema = z.record(z.string(), z.json());

function rec(value: Json | null | undefined): Row | null {
  if (value === null || value === undefined || Array.isArray(value)) {
    return null;
  }
  const parsed = rowSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function str(value: Json | undefined, fallback = ""): string {
  const parsed = z.string().safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

function num(value: Json | undefined, fallback = 0): number {
  const parsed = z.number().safeParse(value);
  return parsed.success && Number.isFinite(parsed.data) ? parsed.data : fallback;
}

function bool(value: Json | undefined): boolean {
  return value === true;
}

function nullableStr(value: Json | undefined): string | null {
  const parsed = z.string().safeParse(value);
  return parsed.success ? parsed.data : null;
}

function nullableNum(value: Json | undefined): number | null {
  const parsed = z.number().safeParse(value);
  return parsed.success ? parsed.data : null;
}

function stringArray(value: Json | undefined): Array<string> {
  const parsed = z.array(z.string()).safeParse(value);
  return parsed.success ? parsed.data : [];
}

function errorMessage(error: Error): string {
  if (error instanceof DzshipError) {
    if (error.code === "rate_limited" && error.retryAfter !== null) {
      return `${error.code}: ${error.message} (retry after ${String(error.retryAfter)}s)`;
    }
    return `${error.code}: ${error.message}`;
  }
  return error.message;
}

function normalizeCourier(value: string): string {
  return value.toLowerCase().replaceAll(/[^a-z0-9]/gu, "");
}

async function resolveCourierKey(slug: string): Promise<string> {
  const couriers = await getCouriersCached().catch(() => []);
  const exact = couriers.find((c) => c.key === slug);
  if (exact !== undefined) {
    return exact.key;
  }
  const normalized = normalizeCourier(slug);
  const matched = couriers.find((c) => normalizeCourier(c.key) === normalized);
  return matched === undefined ? slug : matched.key;
}

function wilayaCodeFromName(name: string): number {
  const normalized = name.toLowerCase();
  const match = ALGERIA_WILAYAS.find((w) => w.name.toLowerCase() === normalized);
  if (match === undefined) {
    return 16;
  }
  const parsed = Math.trunc(Number(match.code));
  return Number.isFinite(parsed) ? parsed : 16;
}

function statusText(status: string): string {
  switch (status) {
    case "confirmed":
      return "مؤكد / Confirmed";
    case "in_transit":
      return "في الطريق / In transit";
    case "delivered":
      return "تم التسليم / Delivered";
    case "returned":
      return "مرتجع / Returned";
    case "cancelled":
      return "ملغى / Cancelled";
    default:
      return "جديد / New";
  }
}

function orderSummary(order: Row, link: string): string {
  const id = orderNumber(str(order["id"]));
  return [
    `طلب جديد #${id}`,
    `New order #${id}`,
    `الحالة / Status: ${statusText(str(order["status"]))}`,
    `المجموع / Total: ${String(num(order["cod_total_dzd"]))} DZD`,
    `رابط الطلب / Order: ${link}`,
  ].join("\n");
}

async function notifyOrder(
  userId: string,
  title: string,
  body: string,
  orderId: string,
): Promise<void> {
  const admin = deliveryAdmin();
  await admin.from("notifications").insert({
    user_id: userId,
    type: "LISTING_UPDATE",
    title,
    body,
    metadata: { kind: "order", order_id: orderId },
  });
}

async function notifyOrderConfirmed(
  buyerId: string,
  sellerId: string,
  orderId: string,
): Promise<void> {
  const id = orderNumber(orderId);
  const body = statusText("confirmed");
  await Promise.all([
    notifyOrder(buyerId, `تم الموافقة على طلبك #${id} / Order approved`, body, orderId),
    notifyOrder(sellerId, `تم تأكيد الطلب #${id} / Order confirmed`, body, orderId),
  ]);
}

async function addSystemMessage(
  conversationId: string,
  senderId: string,
  recipientId: string,
  content: string,
): Promise<void> {
  const admin = deliveryAdmin();
  await admin.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    recipient_id: recipientId,
    content,
  });
  await admin
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);
}

async function getSellerAccount(
  sellerId: string,
  slug: string,
): Promise<{ credentials: Record<string, string>; is_active: boolean } | null> {
  const admin = deliveryAdmin();
  const { data } = await admin
    .from("seller_delivery_accounts")
    .select("credentials_encrypted, is_active, verified_at")
    .eq("seller_id", sellerId)
    .eq("company_slug", slug)
    .maybeSingle();
  const row = rec(data);
  const encrypted = nullableStr(rec(data)?.["credentials_encrypted"]);
  if (row === null || encrypted === null || encrypted === "") {
    return null;
  }
  const credentials = await decryptCredentials(encrypted);
  return { credentials, is_active: bool(row["is_active"]) && row["verified_at"] !== null };
}

async function assertActiveCompany(slug: string): Promise<Row> {
  const admin = deliveryAdmin();
  const { data } = await admin
    .from("delivery_companies")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  const row = rec(data);
  if (row === null) {
    throw new Error("DELIVERY_COMPANY_UNAVAILABLE");
  }
  return row;
}

async function assertSellerOption(
  adId: string,
  slug: string,
): Promise<{ ad: Row; company: Row | null }> {
  const admin = deliveryAdmin();
  const { data: adData } = await admin.from("ads").select("*").eq("id", adId).maybeSingle();
  const ad = rec(adData);
  if (ad === null || str(ad["status"]) !== "ACTIVE") {
    throw new Error("LISTING_UNAVAILABLE");
  }
  const options = Array.isArray(ad["delivery_options"]) ? ad["delivery_options"] : [];
  if (!options.includes(slug)) {
    throw new Error("DELIVERY_OPTION_UNAVAILABLE");
  }
  const company = await assertActiveCompany(slug);
  if (slug !== "hand_to_hand") {
    const account = await getSellerAccount(str(ad["user_id"]), slug);
    if (account === null || !account.is_active) {
      throw new Error("DELIVERY_COMPANY_UNAVAILABLE");
    }
  }
  return { ad, company };
}

function mapShipment(row: Row | null): ShipmentView | null {
  if (row === null) {
    return null;
  }
  const events: Array<ShipmentEvent> = [];
  if (Array.isArray(row["events"])) {
    for (const item of row["events"]) {
      const event = rec(item);
      if (event !== null) {
        events.push({
          status: str(event["status"]),
          rawStatus: str(event["rawStatus"]),
          timestamp: str(event["timestamp"]),
        });
      }
    }
  }
  return {
    courier: str(row["courier"]),
    tracking_number: str(row["tracking_number"]),
    status: mapCourierStatus(str(row["status"])),
    raw_status: nullableStr(row["raw_status"]),
    events,
    last_synced_at: nullableStr(row["last_synced_at"]),
  };
}

function mapOrder(
  row: Row,
  ad: Row | null,
  shipment: Row | null,
  buyerName: string,
  sellerName: string,
  companyName: string,
): OrderView {
  const images = stringArray(ad?.["images"]);
  const firstImage = images[0] ?? null;
  const rawType = str(row["delivery_type"], "hand_to_hand");
  return {
    id: str(row["id"]),
    ad_id: str(row["ad_id"]),
    ad_title: str(ad?.["title"]),
    ad_image: firstImage,
    buyer_id: str(row["buyer_id"]),
    buyer_name: buyerName,
    buyer_first_name: nullableStr(row["buyer_first_name"]),
    buyer_last_name: nullableStr(row["buyer_last_name"]),
    seller_id: str(row["seller_id"]),
    seller_name: sellerName,
    quantity: num(row["quantity"], 1),
    unit_price_dzd: num(row["unit_price_dzd"]),
    delivery_company_slug: str(row["delivery_company_slug"], "hand_to_hand"),
    delivery_company_name: companyName,
    delivery_type: rawType === "home" || rawType === "stopdesk" ? rawType : "hand_to_hand",
    wilaya_code: nullableNum(row["wilaya_code"]),
    commune_name: nullableStr(row["commune_name"]),
    address: nullableStr(row["address"]),
    phone: str(row["phone"]),
    note: nullableStr(row["note"]),
    stop_desk_id: nullableStr(row["stop_desk_id"]),
    stop_desk_name: nullableStr(row["stop_desk_name"]),
    delivery_fee_dzd: num(row["delivery_fee_dzd"]),
    cod_total_dzd: num(row["cod_total_dzd"]),
    status: parseOrderStatus(str(row["status"], "new")),
    tracking_number: nullableStr(row["tracking_number"]),
    created_at: str(row["created_at"]),
    updated_at: str(row["updated_at"]),
    shipment: mapShipment(shipment),
  };
}

async function loadOrderViews(rows: Array<Row>): Promise<Array<OrderView>> {
  const admin = deliveryAdmin();
  const adIds = [
    ...new Set(
      rows.flatMap((row) => {
        const id = str(row["ad_id"]);
        return id === "" ? [] : [id];
      }),
    ),
  ];
  const userIds = [
    ...new Set([
      ...rows.map((row) => str(row["buyer_id"])),
      ...rows.map((row) => str(row["seller_id"])),
    ]),
  ];
  const orderIds = rows.map((row) => str(row["id"]));
  const [adsRes, profilesRes, shipmentsRes, companiesRes] = await Promise.all([
    adIds.length === 0
      ? Promise.resolve({ data: [] })
      : admin.from("ads").select("id, title, images").in("id", adIds),
    userIds.length === 0
      ? Promise.resolve({ data: [] })
      : admin.from("profiles").select("id, name").in("id", userIds),
    orderIds.length === 0
      ? Promise.resolve({ data: [] })
      : admin.from("shipments").select("*").in("order_id", orderIds),
    admin.from("delivery_companies").select("slug, name, name_fr, name_ar"),
  ]);
  const ads = new Map<string, Row>();
  for (const item of adsRes.data ?? []) {
    const row = rec(item);
    if (row !== null) {
      ads.set(str(row["id"]), row);
    }
  }
  const names = new Map<string, string>();
  for (const item of profilesRes.data ?? []) {
    const row = rec(item);
    if (row !== null) {
      names.set(str(row["id"]), str(row["name"]));
    }
  }
  const shipments = new Map<string, Row>();
  for (const item of shipmentsRes.data ?? []) {
    const row = rec(item);
    if (row !== null) {
      shipments.set(str(row["order_id"]), row);
    }
  }
  const companies = new Map<string, string>();
  for (const item of companiesRes.data ?? []) {
    const row = rec(item);
    if (row !== null) {
      companies.set(str(row["slug"]), str(row["name"]));
    }
  }
  return rows.map((row) =>
    mapOrder(
      row,
      ads.get(str(row["ad_id"])) ?? null,
      shipments.get(str(row["id"])) ?? null,
      names.get(str(row["buyer_id"])) ?? "",
      names.get(str(row["seller_id"])) ?? "",
      companies.get(str(row["delivery_company_slug"])) ??
        (str(row["delivery_company_slug"]) === "hand_to_hand"
          ? "Hand-to-hand"
          : str(row["delivery_company_slug"])),
    ),
  );
}

async function syncShipmentRow(orderId: string): Promise<void> {
  const admin = deliveryAdmin();
  const { data: orderData } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  const order = rec(orderData);
  if (order === null) {
    return;
  }
  const { data: shipmentData } = await admin
    .from("shipments")
    .select("*")
    .eq("order_id", orderId)
    .maybeSingle();
  const shipment = rec(shipmentData);
  if (shipment === null) {
    return;
  }
  if (isTerminalStatus(str(shipment["status"]))) {
    return;
  }
  const sellerId = str(order["seller_id"]);
  const slug = str(shipment["courier"]);
  let account: { credentials: Record<string, string>; is_active: boolean } | null;
  try {
    account = await getSellerAccount(sellerId, slug);
  } catch {
    return;
  }
  if (account === null) {
    return;
  }
  let result;
  try {
    const courierKey = await resolveCourierKey(slug);
    result = await track({
      courier: courierKey,
      credentials: account.credentials,
      trackingNumber: str(shipment["tracking_number"]),
    });
  } catch {
    return;
  }
  const mapped = mapCourierStatus(result.status);
  const previous = str(order["status"]);
  const changed = mapped !== previous;
  await admin
    .from("shipments")
    .update({
      status: mapped,
      raw_status: result.status,
      events: result.events,
      last_synced_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", str(shipment["id"]));
  if (!changed) {
    return;
  }
  await applyOrderStatusChange(order, mapped, "auto");
}

async function applyOrderStatusChange(
  order: Row,
  nextStatus: OrderStatus,
  source: "auto" | "seller",
): Promise<void> {
  const admin = deliveryAdmin();
  const orderId = str(order["id"]);
  const sellerId = str(order["seller_id"]);
  const buyerId = str(order["buyer_id"]);
  const previous = str(order["status"], "new");
  await admin
    .from("orders")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  const { data: convData } = await admin
    .from("conversations")
    .select("id")
    .eq("ad_id", str(order["ad_id"]))
    .limit(1)
    .maybeSingle();
  const conversationId = nullableStr(rec(convData)?.["id"]);
  if (conversationId !== null) {
    const sender = source === "seller" ? sellerId : buyerId;
    const recipient = source === "seller" ? buyerId : sellerId;
    const link = `/orders/${orderId}`;
    await addSystemMessage(
      conversationId,
      sender,
      recipient,
      `تحديث حالة الطلب #${orderNumber(orderId)}\nOrder status update\n${statusText(previous)} → ${statusText(nextStatus)}\n${link}`,
    );
  }
  // Order notifications: approval (confirmed) and terminal events only.
  if (nextStatus === "confirmed") {
    await notifyOrderConfirmed(buyerId, sellerId, orderId);
  }
  if (isTerminalStatus(nextStatus)) {
    const title = `تحديث الطلب #${orderNumber(orderId)} / Order update`;
    const body = statusText(nextStatus);
    await Promise.all([
      notifyOrder(buyerId, title, body, orderId),
      notifyOrder(sellerId, title, body, orderId),
    ]);
  }
}

// ─── Seller delivery companies ──────────────────────────────────────────────

export const getSellerDeliveryCompanies = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<SellerDeliveryCompanyView>> => {
    const admin = deliveryAdmin();
    const [companiesRes, accountsRes, couriers] = await Promise.all([
      admin.from("delivery_companies").select("*").eq("is_active", true).order("sort_order"),
      admin
        .from("seller_delivery_accounts")
        .select("company_slug, is_active, verified_at, last_error")
        .eq("seller_id", context.userId),
      getCouriersCached().catch(() => []),
    ]);
    const accounts = new Map<string, Row>();
    for (const item of accountsRes.data ?? []) {
      const row = rec(item);
      if (row !== null) {
        accounts.set(str(row["company_slug"]), row);
      }
    }
    const courierMap = new Map(couriers.map((c) => [c.key, c]));
    const findCourier = (slug: string) =>
      courierMap.get(slug) ??
      couriers.find((c) => normalizeCourier(c.key) === normalizeCourier(slug));
    const result: Array<SellerDeliveryCompanyView> = [];
    for (const item of companiesRes.data ?? []) {
      const row = rec(item);
      if (row === null) {
        continue;
      }
      const slug = str(row["slug"]);
      const isHand = slug === "hand_to_hand";
      const courier = findCourier(slug);
      if (!isHand && courier === undefined) {
        continue;
      }
      const account = accounts.get(slug) ?? null;
      result.push({
        slug,
        name: str(row["name"]),
        name_fr: str(row["name_fr"]),
        name_ar: str(row["name_ar"]),
        base_fee_dzd: num(row["base_fee_dzd"]),
        estimated_days: str(row["estimated_days"]),
        supports_cod: bool(row["supports_cod"]),
        supports_stop_desk: bool(row["supports_stop_desk"]),
        supports_home_delivery: bool(row["supports_home_delivery"]),
        is_active: bool(row["is_active"]),
        is_hand_to_hand: isHand,
        courier_supported: isHand || courier !== undefined,
        required_credentials: isHand || courier === undefined ? [] : courier.requiredCredentials,
        connected: account !== null && account["verified_at"] !== null,
        enabled: account !== null && account["verified_at"] !== null && bool(account["is_active"]),
        verified_at: account === null ? null : nullableStr(account["verified_at"]),
        last_error: account === null ? null : nullableStr(account["last_error"]),
      });
    }
    return result;
  });

const saveCredentialsSchema = z.object({
  companySlug: z.string().trim().min(1).max(80),
  credentials: z.record(z.string(), z.string()),
});

export const saveSellerDeliveryCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => saveCredentialsSchema.parse(input))
  .handler(async ({ context, data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const slug = data.companySlug;
    if (slug === "hand_to_hand") {
      return { ok: false, error: "hand_to_hand needs no keys" };
    }
    try {
      await assertActiveCompany(slug);
    } catch {
      return { ok: false, error: "DELIVERY_COMPANY_UNAVAILABLE" };
    }
    const couriers = await getCouriersCached().catch(() => []);
    const courierKey = await resolveCourierKey(slug);
    const courier = couriers.find((c) => c.key === courierKey);
    if (courier === undefined) {
      return { ok: false, error: "NOT_SUPPORTED: courier is not available on dzship" };
    }
    const credentials: Record<string, string> = {};
    for (const field of courier.requiredCredentials) {
      const value = (data.credentials[field] ?? "").trim();
      if (value === "") {
        return { ok: false, error: `Missing credential: ${field}` };
      }
      credentials[field] = value;
    }
    const admin = deliveryAdmin();
    try {
      await testCredentials(courierKey, credentials);
    } catch (error) {
      const message = (error instanceof Error ? errorMessage(error) : "Unexpected delivery error");
      await admin.from("seller_delivery_accounts").upsert({
        seller_id: context.userId,
        company_slug: slug,
        is_active: false,
        last_error: message,
        updated_at: new Date().toISOString(),
      });
      return { ok: false, error: message };
    }
    const encrypted = await encryptCredentials(credentials);
    const { error } = await admin.from("seller_delivery_accounts").upsert({
      seller_id: context.userId,
      company_slug: slug,
      credentials_encrypted: encrypted,
      is_active: true,
      verified_at: new Date().toISOString(),
      last_error: null,
      updated_at: new Date().toISOString(),
    });
    if (error !== null) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  });

const toggleSchema = z.object({
  companySlug: z.string().trim().min(1).max(80),
  isActive: z.boolean(),
});

export const toggleSellerDeliveryAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => toggleSchema.parse(input))
  .handler(async ({ context, data }): Promise<{ ok: boolean }> => {
    const admin = deliveryAdmin();
    const { data: existing } = await admin
      .from("seller_delivery_accounts")
      .select("id, verified_at, credentials_encrypted")
      .eq("seller_id", context.userId)
      .eq("company_slug", data.companySlug)
      .maybeSingle();
    const row = rec(existing);
    if (row === null) {
      return { ok: false };
    }
    if (
      data.isActive &&
      (row["verified_at"] === null || nullableStr(row["credentials_encrypted"]) === null)
    ) {
      return { ok: false };
    }
    const { error } = await admin
      .from("seller_delivery_accounts")
      .update({ is_active: data.isActive, updated_at: new Date().toISOString() })
      .eq("id", str(row["id"]));
    return { ok: error === null };
  });

export const getSellerDeliveryOptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<AdDeliveryOption>> => {
    const admin = deliveryAdmin();
    const [companiesRes, accountsRes] = await Promise.all([
      admin.from("delivery_companies").select("*").eq("is_active", true).order("sort_order"),
      admin
        .from("seller_delivery_accounts")
        .select("company_slug, is_active, verified_at")
        .eq("seller_id", context.userId)
        .eq("is_active", true),
    ]);
    const activeSlugs = new Set(
      (accountsRes.data ?? [])
        .map((item) => rec(item))
        .filter((row): row is Row => row !== null && row["verified_at"] !== null)
        .map((row) => str(row["company_slug"])),
    );
    const result: Array<AdDeliveryOption> = [];
    for (const item of companiesRes.data ?? []) {
      const row = rec(item);
      if (row === null) {
        continue;
      }
      const slug = str(row["slug"]);
      const isHand = slug === "hand_to_hand";
      if (!isHand && !activeSlugs.has(slug)) {
        continue;
      }
      result.push({
        slug,
        name: str(row["name"]),
        name_fr: str(row["name_fr"]),
        name_ar: str(row["name_ar"]),
        base_fee_dzd: num(row["base_fee_dzd"]),
        supports_home: bool(row["supports_home_delivery"]),
        supports_stop_desk: bool(row["supports_stop_desk"]),
        is_hand_to_hand: isHand,
      });
    }
    return result;
  });

// ─── Buyer: listing delivery info, reference data, quote, desks ─────────────

const adIdSchema = z.object({ adId: z.uuid() });

export const getAdOrderInfo = createServerFn({ method: "GET" })
  .validator((input) => adIdSchema.parse(input))
  .handler(async ({ data }): Promise<AdOrderInfo | null> => {
    const admin = deliveryAdmin();
    const { data: adData } = await admin.from("ads").select("*").eq("id", data.adId).maybeSingle();
    const ad = rec(adData);
    if (ad === null) {
      return null;
    }
    const sellerId = str(ad["user_id"]);
    const adOptions = stringArray(ad["delivery_options"]);
    const [companiesRes, accountsRes, profileRes] = await Promise.all([
      admin.from("delivery_companies").select("*").eq("is_active", true),
      admin
        .from("seller_delivery_accounts")
        .select("company_slug")
        .eq("seller_id", sellerId)
        .eq("is_active", true)
        .not("verified_at", "is", null),
      admin.from("profiles").select("name, wilaya").eq("id", sellerId).maybeSingle(),
    ]);
    const enabledSlugs = new Set(
      (accountsRes.data ?? [])
        .map((item) => rec(item))
        .filter((row): row is Row => row !== null)
        .map((row) => str(row["company_slug"])),
    );
    const options: Array<AdDeliveryOption> = [];
    for (const item of companiesRes.data ?? []) {
      const row = rec(item);
      if (row === null) {
        continue;
      }
      const slug = str(row["slug"]);
      if (!adOptions.includes(slug)) {
        continue;
      }
      const isHand = slug === "hand_to_hand";
      if (!isHand && !enabledSlugs.has(slug)) {
        continue;
      }
      options.push({
        slug,
        name: str(row["name"]),
        name_fr: str(row["name_fr"]),
        name_ar: str(row["name_ar"]),
        base_fee_dzd: num(row["base_fee_dzd"]),
        supports_home: bool(row["supports_home_delivery"]),
        supports_stop_desk: bool(row["supports_stop_desk"]),
        is_hand_to_hand: isHand,
      });
    }
    const sellerProfile = rec(profileRes.data);
    const sellerWilaya = str(sellerProfile?.["wilaya"], str(ad["wilaya"]));
    const images = stringArray(ad["images"]);
    return {
      ad_id: str(ad["id"]),
      ad_title: str(ad["title"]),
      ad_price: num(ad["price"]),
      ad_images: images,
      seller_id: sellerId,
      seller_name: str(sellerProfile?.["name"]),
      seller_wilaya_code: wilayaCodeFromName(sellerWilaya),
      payment_options: stringArray(ad["payment_options"]),
      delivery_options: options,
    };
  });

const referenceSchema = z.object({ wilayaCode: z.number().int().min(1).max(58).optional() });

export const getDeliveryReference = createServerFn({ method: "GET" })
  .validator((input) => referenceSchema.parse(input))
  .handler(async ({ data }): Promise<DeliveryReference> => {
    const wilayas = await getWilayasCached().catch(() => []);
    const communes =
      data.wilayaCode === undefined ? [] : await getCommunesCached(data.wilayaCode).catch(() => []);
    return { wilayas, communes };
  });

const quoteSchema = z.object({
  adId: z.uuid(),
  companySlug: z.string().trim().min(1).max(80),
  deliveryType: z.enum(["home", "stopdesk"]),
  wilayaCode: z.number().int().min(1).max(58),
  communeName: z.string().trim().max(120).optional(),
});

export const getDeliveryQuote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => quoteSchema.parse(input))
  .handler(
    async ({
      data,
    }): Promise<
      | { ok: true; deliveryFee: number; total: number; estimatedDays: number | null }
      | { ok: false; error: string }
    > => {
      try {
        const { ad } = await assertSellerOption(data.adId, data.companySlug);
        if (data.companySlug === "hand_to_hand") {
          return { ok: true, deliveryFee: 0, total: 0, estimatedDays: 0 };
        }
        const account = await getSellerAccount(str(ad["user_id"]), data.companySlug);
        if (account === null) {
          return { ok: false, error: "DELIVERY_COMPANY_UNAVAILABLE" };
        }
        const courierKey = await resolveCourierKey(data.companySlug);
        const rate = await getRates({
          courier: courierKey,
          credentials: account.credentials,
          fromWilaya: wilayaCodeFromName(str(ad["wilaya"])),
          toWilaya: data.wilayaCode,
          toCommune: data.communeName,
          deliveryType: data.deliveryType,
          codAmount: Math.round(num(ad["price"])),
        });
        return {
          ok: true,
          deliveryFee: Math.round(rate.deliveryFee),
          total: Math.round(rate.total),
          estimatedDays: rate.estimatedDays,
        };
      } catch (error) {
        return { ok: false, error: (error instanceof Error ? errorMessage(error) : "Unexpected delivery error") };
      }
    },
  );

const desksSchema = z.object({
  adId: z.uuid(),
  companySlug: z.string().trim().min(1).max(80),
  wilayaCode: z.number().int().min(1).max(58),
});

export const getDeliveryDesks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => desksSchema.parse(input))
  .handler(
    async ({
      data,
    }): Promise<
      | {
          ok: true;
          desks: Array<{
            id: string;
            name: string;
            communeName: string | null;
            address: string | null;
          }>;
        }
      | { ok: false; error: string }
    > => {
      try {
        const { ad } = await assertSellerOption(data.adId, data.companySlug);
        if (data.companySlug === "hand_to_hand") {
          return { ok: true, desks: [] };
        }
        const account = await getSellerAccount(str(ad["user_id"]), data.companySlug);
        if (account === null) {
          return { ok: false, error: "DELIVERY_COMPANY_UNAVAILABLE" };
        }
        const courierKey = await resolveCourierKey(data.companySlug);
        const desks = await getDesksCached(courierKey, data.wilayaCode, account.credentials);
        return {
          ok: true,
          desks: desks.map((desk) => ({
            id: desk.id,
            name: desk.name,
            communeName: desk.communeName,
            address: desk.address,
          })),
        };
      } catch (error) {
        return { ok: false, error: (error instanceof Error ? errorMessage(error) : "Unexpected delivery error") };
      }
    },
  );

// ─── Orders ─────────────────────────────────────────────────────────────────

const createOrderSchema = z.object({
  adId: z.uuid(),
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(60),
  quantity: z.number().int().min(1).max(99),
  deliveryCompanySlug: z.string().trim().min(1).max(80),
  deliveryType: z.enum(["hand_to_hand", "home", "stopdesk"]),
  wilayaCode: z.number().int().min(1).max(58).nullable(),
  communeName: z.string().trim().max(120).nullable(),
  address: z.string().trim().max(255).nullable(),
  phone: z
    .string()
    .trim()
    .regex(/^0[567]\d{8}$/u),
  paymentMethod: z.string().trim().max(80).nullable().optional(),
  note: z.string().trim().max(500).nullable(),
  stopDeskId: z.string().trim().max(160).nullable(),
  stopDeskName: z.string().trim().max(255).nullable(),
});

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => createOrderSchema.parse(input))
  .handler(
    async ({
      context,
      data,
    }): Promise<{ ok: true; orderId: string } | { ok: false; error: string; orderId?: string }> => {
      const admin = deliveryAdmin();
      const { data: adData } = await admin
        .from("ads")
        .select("*")
        .eq("id", data.adId)
        .maybeSingle();
      const ad = rec(adData);
      if (ad === null || str(ad["status"]) !== "ACTIVE") {
        return { ok: false, error: "LISTING_UNAVAILABLE" };
      }
      const sellerId = str(ad["user_id"]);
      if (sellerId === context.userId) {
        return { ok: false, error: "CANNOT_ORDER_OWN_LISTING" };
      }
      try {
        await assertSellerOption(data.adId, data.deliveryCompanySlug);
      } catch (error) {
        return { ok: false, error: (error instanceof Error ? errorMessage(error) : "Unexpected delivery error") };
      }
      const isHand = data.deliveryCompanySlug === "hand_to_hand";
      if (isHand !== (data.deliveryType === "hand_to_hand")) {
        return { ok: false, error: "INVALID_DELIVERY_TYPE" };
      }
      if (
        !isHand &&
        (data.wilayaCode === null || data.communeName === null || data.communeName === "")
      ) {
        return { ok: false, error: "WILAYA_REQUIRED" };
      }
      if (data.deliveryType === "home" && (data.address === null || data.address === "")) {
        return { ok: false, error: "ADDRESS_REQUIRED" };
      }
      if (
        data.deliveryType === "stopdesk" &&
        (data.stopDeskId === null || data.stopDeskId === "")
      ) {
        return { ok: false, error: "DESK_REQUIRED" };
      }
      const quantity = data.quantity;
      const unitPrice = Math.round(num(ad["price"]));
      const productTotal = unitPrice * quantity;
      let deliveryFee = 0;
      let account: { credentials: Record<string, string>; is_active: boolean } | null = null;
      const fromWilaya = wilayaCodeFromName(str(ad["wilaya"]));
      const courierKey = isHand ? "" : await resolveCourierKey(data.deliveryCompanySlug);
      if (!isHand && data.wilayaCode !== null) {
        account = await getSellerAccount(sellerId, data.deliveryCompanySlug);
        if (account === null || !account.is_active) {
          return { ok: false, error: "DELIVERY_COMPANY_UNAVAILABLE" };
        }
        try {
          const rate = await getRates({
            courier: courierKey,
            credentials: account.credentials,
            fromWilaya,
            toWilaya: data.wilayaCode,
            toCommune: data.communeName ?? undefined,
            deliveryType: data.deliveryType === "stopdesk" ? "stopdesk" : "home",
            codAmount: productTotal,
          });
          deliveryFee = Math.round(rate.deliveryFee);
        } catch (error) {
          return { ok: false, error: (error instanceof Error ? errorMessage(error) : "Unexpected delivery error") };
        }
      }
      const orderId = crypto.randomUUID();
      const now = new Date().toISOString();
      const noteParts = [
        data.paymentMethod === null || data.paymentMethod === undefined || data.paymentMethod === ""
          ? ""
          : data.paymentMethod,
        data.note ?? "",
      ].filter((part) => part !== "");
      const orderRow = {
        id: orderId,
        ad_id: data.adId,
        buyer_id: context.userId,
        buyer_first_name: data.firstName,
        buyer_last_name: data.lastName,
        seller_id: sellerId,
        quantity,
        unit_price_dzd: unitPrice,
        delivery_company_slug: data.deliveryCompanySlug,
        delivery_type: data.deliveryType,
        wilaya_code: data.wilayaCode,
        commune_name: data.communeName,
        address: data.address,
        phone: data.phone,
        note: noteParts.length === 0 ? null : noteParts.join(" · "),
        stop_desk_id: data.stopDeskId,
        stop_desk_name: data.stopDeskName,
        delivery_fee_dzd: deliveryFee,
        cod_total_dzd: productTotal + deliveryFee,
        status: "new",
        created_at: now,
        updated_at: now,
      };
      const { error: insertError } = await admin.from("orders").insert(orderRow);
      if (insertError !== null) {
        return { ok: false, error: insertError.message };
      }
      const link = `/orders/${orderId}`;
      const { data: convId, error: convError } = await context.supabase.rpc(
        "start_or_get_conversation",
        { _other_user_id: sellerId, _ad_id: data.adId },
      );
      if (convError === null && convId !== null) {
        await addSystemMessage(convId, context.userId, sellerId, orderSummary(orderRow, link));
      }
      await Promise.all([
        notifyOrder(
          sellerId,
          `طلب جديد #${orderNumber(orderId)} / New order`,
          `${str(ad["title"])} · ${String(productTotal + deliveryFee)} DZD`,
          orderId,
        ),
        notifyOrder(
          context.userId,
          `تم إرسال الطلب #${orderNumber(orderId)} / Order placed`,
          `${str(ad["title"])} · ${String(productTotal + deliveryFee)} DZD`,
          orderId,
        ),
      ]);
      if (
        !isHand &&
        account !== null &&
        data.deliveryType !== "hand_to_hand" &&
        data.wilayaCode !== null
      ) {
        try {
          const parcel = await createParcel({
            courier: courierKey,
            credentials: account.credentials,
            fromWilaya,
            order: {
              reference: orderId,
              recipient: {
                fullName: `${data.firstName} ${data.lastName}`.trim(),
                phone: data.phone,
                wilayaCode: data.wilayaCode,
                communeName: data.communeName ?? "",
                addressLine: data.address ?? undefined,
              },
              deliveryType: data.deliveryType === "stopdesk" ? "stopdesk" : "home",
              stopDeskId: data.stopDeskId ?? undefined,
              productList: `${str(ad["title"])} x${String(quantity)}`,
              codAmount: productTotal + deliveryFee,
              notes: data.note ?? undefined,
            },
          });
          const shipmentStatus = mapCourierStatus(parcel.status);
          await admin.from("shipments").insert({
            order_id: orderId,
            seller_id: sellerId,
            courier: data.deliveryCompanySlug,
            tracking_number: parcel.trackingNumber,
            status: shipmentStatus,
            raw_status: parcel.status,
            events: [],
            last_synced_at: now,
          });
          await admin
            .from("orders")
            .update({
              status: "confirmed",
              tracking_number: parcel.trackingNumber,
              updated_at: new Date().toISOString(),
            })
            .eq("id", orderId);
          await notifyOrderConfirmed(context.userId, sellerId, orderId);
          if (convError === null && convId !== null) {
            await addSystemMessage(
              convId,
              context.userId,
              sellerId,
              `تم إنشاء شحنة رقم ${parcel.trackingNumber}\nParcel created: ${parcel.trackingNumber}\n${link}`,
            );
          }
        } catch (error) {
          const message = (error instanceof Error ? errorMessage(error) : "Unexpected delivery error");
          await admin
            .from("orders")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("id", orderId);
          return { ok: false, error: message, orderId };
        }
      }
      return { ok: true, orderId };
    },
  );

const listOrdersSchema = z.object({
  role: z.enum(["buyer", "seller"]),
  status: z.string().optional(),
});

export const listOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => listOrdersSchema.parse(input))
  .handler(async ({ context, data }): Promise<Array<OrderView>> => {
    const admin = deliveryAdmin();
    const column = data.role === "seller" ? "seller_id" : "buyer_id";
    let query = admin
      .from("orders")
      .select("*")
      .eq(column, context.userId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (data.status !== undefined && data.status !== "" && data.status !== "all") {
      query = query.eq("status", data.status);
    }
    const { data: rows } = await query;
    const list = (rows ?? []).map((item) => rec(item)).filter((row): row is Row => row !== null);
    const views = await loadOrderViews(list);
    if (data.role === "seller") {
      const pending = views
        .filter(
          (view) =>
            view.delivery_type !== "hand_to_hand" &&
            !isTerminalStatus(view.status) &&
            view.tracking_number !== null,
        )
        .slice(0, 8);
      if (pending.length > 0) {
        await Promise.allSettled(pending.map((view) => syncShipmentRow(view.id)));
        return loadOrderViews(list);
      }
    }
    return views;
  });

const adOrderSchema = z.object({ adId: z.uuid() });

export const getAdBuyerOrder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => adOrderSchema.parse(input))
  .handler(async ({ context, data }): Promise<OrderView | null> => {
    const admin = deliveryAdmin();
    const { data: rows } = await admin
      .from("orders")
      .select("*")
      .eq("ad_id", data.adId)
      .eq("buyer_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1);
    const latest = (Array.isArray(rows) ? rows : [])
      .map((item) => rec(item))
      .find((row): row is Row => row !== null);
    if (latest === undefined) {
      return null;
    }
    if (str(latest["delivery_company_slug"]) !== "hand_to_hand") {
      await syncShipmentRow(str(latest["id"]));
    }
    const views = await loadOrderViews([latest]);
    return views[0] ?? null;
  });

export const getAdSellerOrder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => adOrderSchema.parse(input))
  .handler(async ({ context, data }): Promise<OrderView | null> => {
    const admin = deliveryAdmin();
    const { data: rows } = await admin
      .from("orders")
      .select("*")
      .eq("ad_id", data.adId)
      .eq("seller_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1);
    const latest = (Array.isArray(rows) ? rows : [])
      .map((item) => rec(item))
      .find((row): row is Row => row !== null);
    if (latest === undefined) {
      return null;
    }
    if (str(latest["delivery_company_slug"]) !== "hand_to_hand") {
      await syncShipmentRow(str(latest["id"]));
    }
    const views = await loadOrderViews([latest]);
    return views[0] ?? null;
  });

const orderIdSchema = z.object({ orderId: z.uuid() });

async function loadOrderForUser(orderId: string, userId: string): Promise<OrderView | null> {
  const admin = deliveryAdmin();
  const { data } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
  const row = rec(data);
  if (row === null) {
    return null;
  }
  if (str(row["buyer_id"]) !== userId && str(row["seller_id"]) !== userId) {
    const { data: role } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "super_admin")
      .maybeSingle();
    if (role === null) {
      return null;
    }
  }
  const views = await loadOrderViews([row]);
  return views[0] ?? null;
}

export const getOrder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => orderIdSchema.parse(input))
  .handler(async ({ context, data }): Promise<OrderView | null> => {
    const admin = deliveryAdmin();
    const { data: row } = await admin
      .from("orders")
      .select("id, buyer_id, seller_id, delivery_company_slug")
      .eq("id", data.orderId)
      .maybeSingle();
    const order = rec(row);
    if (order === null) {
      return null;
    }
    const allowed =
      str(order["buyer_id"]) === context.userId ||
      str(order["seller_id"]) === context.userId ||
      (await isSuperAdmin(context.userId));
    if (!allowed) {
      return null;
    }
    if (
      str(order["delivery_company_slug"]) !== "hand_to_hand" &&
      (str(order["buyer_id"]) === context.userId || str(order["seller_id"]) === context.userId)
    ) {
      await syncShipmentRow(data.orderId);
    }
    return loadOrderForUser(data.orderId, context.userId);
  });

async function isSuperAdmin(userId: string): Promise<boolean> {
  const admin = deliveryAdmin();
  const { data } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "super_admin")
    .maybeSingle();
  return data !== null;
}

export const syncOrderTracking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => orderIdSchema.parse(input))
  .handler(async ({ context, data }): Promise<{ ok: boolean }> => {
    const admin = deliveryAdmin();
    const { data: row } = await admin
      .from("orders")
      .select("buyer_id, seller_id, delivery_company_slug")
      .eq("id", data.orderId)
      .maybeSingle();
    const order = rec(row);
    if (order === null) {
      return { ok: false };
    }
    const allowed =
      str(order["buyer_id"]) === context.userId ||
      str(order["seller_id"]) === context.userId ||
      (await isSuperAdmin(context.userId));
    if (!allowed || str(order["delivery_company_slug"]) === "hand_to_hand") {
      return { ok: false };
    }
    await syncShipmentRow(data.orderId);
    return { ok: true };
  });

const updateStatusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(["confirmed", "in_transit", "delivered", "cancelled"]),
});

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => updateStatusSchema.parse(input))
  .handler(async ({ context, data }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const admin = deliveryAdmin();
    const { data: row } = await admin
      .from("orders")
      .select("*")
      .eq("id", data.orderId)
      .maybeSingle();
    const order = rec(row);
    if (order === null || str(order["seller_id"]) !== context.userId) {
      return { ok: false, error: "FORBIDDEN" };
    }
    if (str(order["delivery_company_slug"]) !== "hand_to_hand") {
      return { ok: false, error: "COURIER_ORDER_STATUS_IS_AUTOMATIC" };
    }
    const current = parseOrderStatus(str(order["status"], "new"));
    if (!HAND_TO_HAND_FLOW[current].includes(data.status)) {
      return { ok: false, error: "INVALID_STATUS_TRANSITION" };
    }
    await applyOrderStatusChange(order, data.status, "seller");
    return { ok: true };
  });

// ─── Admin: sellers connected to each delivery company (never credentials) ──

export const adminListSellerDelivery = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<AdminSellerDeliveryRow>> => {
    if (!(await isSuperAdmin(context.userId))) {
      return [];
    }
    const admin = deliveryAdmin();
    const { data: rows } = await admin
      .from("seller_delivery_accounts")
      .select("seller_id, company_slug, is_active, verified_at, last_error, updated_at")
      .order("updated_at", { ascending: false });
    const sellerIds = [
      ...new Set(
        (rows ?? [])
          .map((item) => rec(item))
          .filter((row): row is Row => row !== null)
          .map((row) => str(row["seller_id"])),
      ),
    ];
    const { data: profiles } =
      sellerIds.length === 0
        ? { data: [] }
        : await admin.from("profiles").select("id, name").in("id", sellerIds);
    const names = new Map<string, string>();
    for (const item of profiles ?? []) {
      const row = rec(item);
      if (row !== null) {
        names.set(str(row["id"]), str(row["name"]));
      }
    }
    return (rows ?? [])
      .map((item) => rec(item))
      .filter((row): row is Row => row !== null)
      .map((row) => ({
        seller_id: str(row["seller_id"]),
        seller_name: names.get(str(row["seller_id"])) ?? "",
        company_slug: str(row["company_slug"]),
        is_active: bool(row["is_active"]),
        verified_at: nullableStr(row["verified_at"]),
        last_error: nullableStr(row["last_error"]),
        updated_at: str(row["updated_at"]),
      }));
  });
