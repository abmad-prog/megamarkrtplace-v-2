// MEGA Marketplace — automatic tracking sync for open shipments.
// Called by pg_cron + pg_net every 30-60 minutes, or manually with the secret.
//
// 1) supabase secrets set CRON_SECRET=<long random string> DELIVERY_CREDENTIALS_KEY=<same key as the web app>
// 2) supabase functions deploy sync-shipments --no-verify-jwt
// 3) Schedule with pg_cron (see the comment at the end of supabase/delivery_orders.sql).
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@4.6.7";
import type { Database, Json } from "../../../src/integrations/supabase/types.ts";

const DZSHIP_URL = "https://freeship.dzbuild.com";

const STATUS_MAP = {
  created: "new",
  pending_pickup: "new",
  picked_up: "in_transit",
  in_transit: "in_transit",
  at_hub: "in_transit",
  out_for_delivery: "in_transit",
  delivery_attempted: "in_transit",
  on_hold: "in_transit",
  unknown: "in_transit",
  delivered: "delivered",
  returned: "returned",
  return_in_transit: "returned",
  cancelled: "cancelled",
  lost: "cancelled",
} satisfies Record<string, string>;

type StatusKey = keyof typeof STATUS_MAP;

function isStatusKey(value: string): value is StatusKey {
  return Object.hasOwn(STATUS_MAP, value);
}

const credentialsSchema = z.record(z.string(), z.string().optional());

const trackSchema = z.object({
  status: z.string(),
  events: z.array(z.record(z.string(), z.json())).optional(),
});

type ShipmentRow = {
  id: string;
  order_id: string;
  seller_id: string;
  courier: string;
  tracking_number: string;
  status: string;
};

function json(body: Json, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.codePointAt(i) ?? 0;
  }
  return bytes;
}

async function decryptCredentials(
  payload: string,
  secret: string,
): Promise<Record<string, string>> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  const key = await crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["decrypt"]);
  const bytes = fromBase64(payload);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12) },
    key,
    bytes.slice(12),
  );
  const raw: unknown = JSON.parse(new TextDecoder().decode(plain));
  const parsed = credentialsSchema.safeParse(raw);
  const result: Record<string, string> = {};
  if (parsed.success) {
    for (const [name, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {result[name] = value;}
    }
  }
  return result;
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

type AdminClient = ReturnType<typeof createClient<Database>>;

interface SyncOutcome {
  synced: boolean;
  changed: boolean;
}

async function syncShipment(
  admin: AdminClient,
  shipment: ShipmentRow,
  encryptionSecret: string,
): Promise<SyncOutcome> {
  const { data: account } = await admin
    .from("seller_delivery_accounts")
    .select("credentials_encrypted")
    .eq("seller_id", shipment.seller_id)
    .eq("company_slug", shipment.courier)
    .maybeSingle();
  if (account === null || account.credentials_encrypted === null || account.credentials_encrypted === "") {
    return { synced: false, changed: false };
  }
  try {
    const credentials = await decryptCredentials(account.credentials_encrypted, encryptionSecret);
    const response = await fetch(`${DZSHIP_URL}/v1/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courier: shipment.courier.toLowerCase().replaceAll(/[^a-z0-9]/gu, ""),
        credentials,
        trackingNumber: shipment.tracking_number,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {return { synced: false, changed: false };}
    const rawPayload: unknown = await response.json();
    const parsedPayload = trackSchema.safeParse(rawPayload);
    if (!parsedPayload.success) {return { synced: false, changed: false };}
    const payload = parsedPayload.data;
    const next = isStatusKey(payload.status) ? STATUS_MAP[payload.status] : "in_transit";
    const now = new Date().toISOString();
    await admin
      .from("shipments")
      .update({
        status: next,
        raw_status: payload.status,
        events: payload.events ?? [],
        last_synced_at: now,
        updated_at: now,
      })
      .eq("id", shipment.id);

    const { data: order } = await admin
      .from("orders")
      .select("id, ad_id, buyer_id, seller_id, status")
      .eq("id", shipment.order_id)
      .maybeSingle();
    if (order === null || next === order.status) {
      return { synced: true, changed: false };
    }
    await admin.from("orders").update({ status: next, updated_at: now }).eq("id", order.id);
    const { data: conversation } = await admin
      .from("conversations")
      .select("id")
      .eq("ad_id", order.ad_id)
      .limit(1)
      .maybeSingle();
    if (conversation !== null) {
      await admin.from("messages").insert({
        conversation_id: conversation.id,
        sender_id: order.buyer_id,
        recipient_id: order.seller_id,
        content: `تحديث حالة الطلب #${order.id.slice(0, 8).toUpperCase()}\nOrder status update\n${statusText(order.status)} → ${statusText(next)}\n/orders/${order.id}`,
      });
      await admin.from("conversations").update({ updated_at: now }).eq("id", conversation.id);
    }
    // Order notifications are limited to the first (placed) and last (terminal) events.
    if (next === "delivered" || next === "returned" || next === "cancelled") {
      const title = `تحديث الطلب #${order.id.slice(0, 8).toUpperCase()} / Order update`;
      await admin.from("notifications").insert([
        {
          user_id: order.buyer_id,
          type: "LISTING_UPDATE",
          title,
          body: statusText(next),
          metadata: { kind: "order", order_id: order.id },
        },
        {
          user_id: order.seller_id,
          type: "LISTING_UPDATE",
          title,
          body: statusText(next),
          metadata: { kind: "order", order_id: order.id },
        },
      ]);
    }
    return { synced: true, changed: true };
  } catch {
    // Network or courier errors are retried on the next run.
    return { synced: false, changed: false };
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {return json({ error: "METHOD_NOT_ALLOWED" }, 405);}
  const secret = Deno.env.get("CRON_SECRET");
  if (secret === undefined || req.headers.get("x-cron-secret") !== secret) {
    return json({ error: "FORBIDDEN" }, 403);
  }
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const encryptionSecret =
    Deno.env.get("DELIVERY_CREDENTIALS_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (url === undefined || serviceKey === undefined || encryptionSecret === undefined) {
    return json({ error: "SERVER_MISCONFIGURED" }, 500);
  }
  const admin = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: shipments } = await admin
    .from("shipments")
    .select("id, order_id, seller_id, courier, tracking_number, status")
    .in("status", ["new", "confirmed", "in_transit"])
    .limit(100);

  const outcomes = await Promise.all(
    (shipments ?? []).map((shipment) => syncShipment(admin, shipment, encryptionSecret)),
  );
  const synced = outcomes.filter((outcome) => outcome.synced).length;
  const changed = outcomes.filter((outcome) => outcome.changed).length;
  return json({ synced, changed });
});
