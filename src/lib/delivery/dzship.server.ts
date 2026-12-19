// Unified shipping layer. All calls go to dzship from the server only.
// Replace the body of these functions with another provider (for example a
// courier-dz Node service) without changing the rest of the app.
import { z } from "zod";

const BASE_URL = "https://freeship.dzbuild.com";

export type DzshipErrorCode =
  | "VALIDATION_ERROR"
  | "CONFIGURATION_ERROR"
  | "EGRESS_BLOCKED"
  | "NOT_FOUND"
  | "invalid_phone"
  | "NOT_SUPPORTED"
  | "rate_limited"
  | "COURIER_ERROR"
  | "HTTP_ERROR"
  | "overloaded"
  | "NETWORK_ERROR";

export class DzshipError extends Error {
  code: DzshipErrorCode;
  status: number;
  fields: Record<string, string>;
  retryAfter: number | null;

  constructor(
    code: DzshipErrorCode,
    message: string,
    status: number,
    fields: Record<string, string> = {},
    retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "DzshipError";
    this.code = code;
    this.status = status;
    this.fields = fields;
    this.retryAfter = retryAfter;
  }
}

export const courierInfoSchema = z.object({
  key: z.string(),
  name: z.string(),
  platform: z.string(),
  requiredCredentials: z.array(z.string()),
  capabilities: z.record(z.string(), z.boolean()),
});

export type CourierInfo = z.infer<typeof courierInfoSchema>;

export interface RateResult {
  deliveryFee: number;
  returnFee: number;
  codFee: number;
  total: number;
  currency: string;
  deliveryType: "home" | "stopdesk";
  estimatedDays: number | null;
}

export const deskInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  wilayaCode: z.number(),
  communeName: z.string().nullable(),
  address: z.string().nullable(),
});

export type DeskInfo = z.infer<typeof deskInfoSchema>;

export interface TrackEvent {
  [key: string]: string;
  status: string;
  rawStatus: string;
  timestamp: string;
}

export interface TrackResult {
  trackingNumber: string;
  status: string;
  events: Array<TrackEvent>;
}

export interface CreateParcelInput {
  courier: string;
  credentials?: Record<string, string>;
  fromWilaya: number;
  timestamp?: string;
  order: {
    reference: string;
    recipient: {
      fullName: string;
      phone: string;
      wilayaCode: number;
      communeName: string;
      addressLine?: string | undefined;
    };
    deliveryType: "home" | "stopdesk";
    stopDeskId?: string | undefined;
    productList: string;
    codAmount: number;
    notes?: string | undefined;
  };
}

export interface CreateParcelResult {
  trackingNumber: string;
  status: string;
  reference: string;
}

type JsonValue =
  | string
  | number
  | boolean
  | null
  | ReadonlyArray<JsonValue>
  | { readonly [key: string]: JsonValue | undefined };

const jsonValueSchema = z.json();

interface RateQuery {
  [key: string]: JsonValue | undefined;
  fromWilaya: number;
  toWilaya: number;
  deliveryType: string;
  toCommune?: string;
  codAmount?: number;
}

interface ParcelRecipient {
  [key: string]: JsonValue | undefined;
  fullName: string;
  phone: string;
  wilayaCode: number;
  communeName: string;
  addressLine?: string | undefined;
}

interface ParcelOrderBody {
  [key: string]: JsonValue | undefined;
  reference: string;
  recipient: ParcelRecipient;
  deliveryType: "home" | "stopdesk";
  stopDeskId?: string;
  productList: string;
  codAmount: number;
  notes?: string;
}

const couriersReplySchema = z.array(z.unknown());
const courierRawSchema = z.object({
  key: z.string(),
  name: z.string().optional(),
  platform: z.string().optional(),
  requiredCredentials: z.array(z.string()).optional(),
  capabilities: z.record(z.string(), z.unknown()).optional(),
});

const wilayasReplySchema = z.array(z.unknown());
const wilayaRawSchema = z.object({
  code: z.number(),
  nameAr: z.string().optional(),
  nameFr: z.string().optional(),
});

const communesReplySchema = z.array(z.unknown());
const communeRawSchema = z.object({
  wilayaCode: z.number().optional(),
  nameFr: z.string(),
  nameAr: z.string().optional(),
});

const desksReplySchema = z.array(z.unknown());
const deskRawSchema = z.object({
  id: z.string(),
  name: z.string(),
  wilayaCode: z.number().optional(),
  communeName: z.string().optional(),
  address: z.string().optional(),
});

const rateRawSchema = z.object({
  deliveryFee: z.number(),
  returnFee: z.number().optional(),
  codFee: z.number().optional(),
  total: z.number().optional(),
  currency: z.string().optional(),
  deliveryType: z.string().optional(),
  estimatedDays: z.number().optional(),
});

const parcelRawSchema = z.object({
  trackingNumber: z.string(),
  status: z.string(),
  reference: z.string().optional(),
});

const trackRawSchema = z.object({
  trackingNumber: z.string().optional(),
  status: z.string(),
  events: z
    .array(
      z.object({
        status: z.string(),
        rawStatus: z.string().optional(),
        timestamp: z.string().optional(),
      }),
    )
    .optional(),
});

const errorEnvelopeSchema = z.object({
  error: z
    .object({
      code: z.string().optional(),
      message: z.string().optional(),
      fields: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
});

/**
 * Sends one JSON request to dzship and validates the reply shape.
 * @param path API path.
 * @param init Method and optional JSON body.
 * @returns The parsed reply payload.
 */
async function request(
  path: string,
  init: { method: "GET" | "POST"; body?: JsonValue },
): Promise<JsonValue> {
  let response: Response;
  try {
    const requestInit: RequestInit = {
      method: init.method,
      signal: AbortSignal.timeout(20_000),
    };
    if (init.body !== undefined) {
      requestInit.headers = { "Content-Type": "application/json" };
      requestInit.body = JSON.stringify(init.body);
    }
    response = await fetch(`${BASE_URL}${path}`, requestInit);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    throw new DzshipError("NETWORK_ERROR", message, 0);
  }
  let payload: JsonValue;
  try {
    const parsed = jsonValueSchema.safeParse(await response.json());
    payload = parsed.success ? parsed.data : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const envelope = errorEnvelopeSchema.safeParse(payload);
    const error = envelope.success ? envelope.data.error : undefined;
    const rawCode = error?.code ?? "COURIER_ERROR";
    const message = error?.message ?? "Courier request failed";
    const fields: Record<string, string> = {};
    if (error?.fields !== undefined) {
      for (const [key, value] of Object.entries(error.fields)) {
        const parsed = z.string().safeParse(value);
        if (parsed.success) {
          fields[key] = parsed.data;
        }
      }
    }
    const known: ReadonlyArray<DzshipErrorCode> = [
      "VALIDATION_ERROR",
      "CONFIGURATION_ERROR",
      "EGRESS_BLOCKED",
      "NOT_FOUND",
      "invalid_phone",
      "NOT_SUPPORTED",
      "rate_limited",
      "COURIER_ERROR",
      "HTTP_ERROR",
      "overloaded",
    ];
    const code: DzshipErrorCode =
      response.status === 429
        ? "rate_limited"
        : (known.find((item) => item === rawCode) ?? "COURIER_ERROR");
    const retryHeader = response.headers.get("Retry-After");
    const retryAfter = retryHeader === null ? null : Number(retryHeader);
    throw new DzshipError(
      code,
      message,
      response.status,
      fields,
      retryAfter !== null && Number.isFinite(retryAfter) ? retryAfter : null,
    );
  }
  return payload;
}

/**
 * Lists couriers with their required credential fields.
 * @returns The couriers supported by the provider.
 */
export async function getCouriers(): Promise<Array<CourierInfo>> {
  const payload = await request("/v1/couriers", { method: "GET" });
  const reply = couriersReplySchema.safeParse(payload);
  if (!reply.success) {
    return [];
  }
  const result: Array<CourierInfo> = [];
  for (const item of reply.data) {
    const parsed = courierRawSchema.safeParse(item);
    if (!parsed.success) {
      continue;
    }
    const row = parsed.data;
    const capabilities: Record<string, boolean> = {};
    if (row.capabilities !== undefined) {
      for (const [key, value] of Object.entries(row.capabilities)) {
        capabilities[key] = value === true;
      }
    }
    result.push({
      key: row.key,
      name: row.name ?? row.key,
      platform: row.platform ?? "",
      requiredCredentials: row.requiredCredentials ?? [],
      capabilities,
    });
  }
  return result;
}

export async function getWilayas(): Promise<
  Array<{ code: number; nameAr: string; nameFr: string }>
> {
  const payload = await request("/v1/wilayas", { method: "GET" });
  const reply = wilayasReplySchema.safeParse(payload);
  if (!reply.success) {
    return [];
  }
  return reply.data.flatMap((item) => {
    const parsed = wilayaRawSchema.safeParse(item);
    if (!parsed.success) {
      return [];
    }
    return [
      {
        code: parsed.data.code,
        nameAr: parsed.data.nameAr ?? "",
        nameFr: parsed.data.nameFr ?? "",
      },
    ];
  });
}

export async function getCommunes(
  wilayaCode: number,
): Promise<Array<{ wilayaCode: number; nameFr: string; nameAr: string }>> {
  const payload = await request(`/v1/communes?wilaya=${String(wilayaCode)}`, { method: "GET" });
  const reply = communesReplySchema.safeParse(payload);
  if (!reply.success) {
    return [];
  }
  return reply.data.flatMap((item) => {
    const parsed = communeRawSchema.safeParse(item);
    if (!parsed.success) {
      return [];
    }
    return [
      {
        wilayaCode: parsed.data.wilayaCode ?? wilayaCode,
        nameFr: parsed.data.nameFr,
        nameAr: parsed.data.nameAr ?? "",
      },
    ];
  });
}

/**
 * Checks courier credentials with a real dzship call.
 * @param courier Courier key from /v1/couriers.
 * @param credentials The seller's own credentials.
 * @returns Resolves when the courier accepts the keys.
 */
export async function testCredentials(
  courier: string,
  credentials: Record<string, string>,
): Promise<void> {
  if (Object.keys(credentials).length === 0) {
    throw new DzshipError("CONFIGURATION_ERROR", "Missing courier credentials", 400);
  }
  await request("/v1/rates", {
    method: "POST",
    body: {
      courier,
      credentials,
      options: { fromWilaya: 16 },
      query: { fromWilaya: 16, toWilaya: 16, deliveryType: "home", codAmount: 1000 },
    },
  });
}

export async function getRates(input: {
  courier: string;
  credentials: Record<string, string>;
  fromWilaya: number;
  toWilaya: number;
  toCommune?: string | undefined;
  deliveryType: "home" | "stopdesk";
  codAmount?: number;
}): Promise<RateResult> {
  const query: RateQuery = {
    fromWilaya: input.fromWilaya,
    toWilaya: input.toWilaya,
    deliveryType: input.deliveryType,
  };
  if (input.toCommune !== undefined && input.toCommune !== "") {
    query["toCommune"] = input.toCommune;
  }
  if (input.codAmount !== undefined) {
    query["codAmount"] = input.codAmount;
  }
  const payload = await request("/v1/rates", {
    method: "POST",
    body: {
      courier: input.courier,
      credentials: input.credentials,
      options: { fromWilaya: input.fromWilaya },
      query,
    },
  });
  const parsed = rateRawSchema.safeParse(payload);
  if (!parsed.success) {
    throw new DzshipError("COURIER_ERROR", "The rate reply is invalid", 424);
  }
  const row = parsed.data;
  return {
    deliveryFee: row.deliveryFee,
    returnFee: row.returnFee ?? 0,
    codFee: row.codFee ?? 0,
    total: row.total ?? row.deliveryFee,
    currency: row.currency ?? "DZD",
    deliveryType: row.deliveryType === "stopdesk" ? "stopdesk" : "home",
    estimatedDays: row.estimatedDays ?? null,
  };
}

export async function getDesks(input: {
  courier: string;
  credentials: Record<string, string>;
  wilayaCode: number;
}): Promise<Array<DeskInfo>> {
  const payload = await request("/v1/desks", {
    method: "POST",
    body: { courier: input.courier, credentials: input.credentials, wilayaCode: input.wilayaCode },
  });
  const reply = desksReplySchema.safeParse(payload);
  if (!reply.success) {
    return [];
  }
  return reply.data.flatMap((item) => {
    const parsed = deskRawSchema.safeParse(item);
    if (!parsed.success) {
      return [];
    }
    return [
      {
        id: parsed.data.id,
        name: parsed.data.name,
        wilayaCode: parsed.data.wilayaCode ?? input.wilayaCode,
        communeName: parsed.data.communeName ?? null,
        address: parsed.data.address ?? null,
      },
    ];
  });
}

export async function createParcel(input: CreateParcelInput): Promise<CreateParcelResult> {
  const recipient: ParcelRecipient = {
    fullName: input.order.recipient.fullName,
    phone: input.order.recipient.phone,
    wilayaCode: input.order.recipient.wilayaCode,
    communeName: input.order.recipient.communeName,
  };
  if (input.order.recipient.addressLine !== undefined) {
    recipient.addressLine = input.order.recipient.addressLine;
  }
  const order: ParcelOrderBody = {
    reference: input.order.reference,
    recipient,
    deliveryType: input.order.deliveryType,
    productList: input.order.productList,
    codAmount: input.order.codAmount,
  };
  if (input.order.stopDeskId !== undefined) {
    order.stopDeskId = input.order.stopDeskId;
  }
  if (input.order.notes !== undefined && input.order.notes !== "") {
    order.notes = input.order.notes.slice(0, 255);
  }
  const body: JsonValue =
    input.credentials === undefined
      ? { courier: input.courier, options: { fromWilaya: input.fromWilaya }, order }
      : {
          courier: input.courier,
          credentials: input.credentials,
          options: { fromWilaya: input.fromWilaya },
          order,
        };
  const payload = await request("/v1/orders", {
    method: "POST",
    body,
  });
  const parsed = parcelRawSchema.safeParse(payload);
  if (!parsed.success) {
    throw new DzshipError("COURIER_ERROR", "The courier reply is invalid", 424);
  }
  return {
    trackingNumber: parsed.data.trackingNumber,
    status: parsed.data.status,
    reference: parsed.data.reference ?? input.order.reference,
  };
}

export async function track(input: {
  courier: string;
  credentials: Record<string, string>;
  trackingNumber: string;
}): Promise<TrackResult> {
  const payload = await request("/v1/track", {
    method: "POST",
    body: {
      courier: input.courier,
      credentials: input.credentials,
      trackingNumber: input.trackingNumber,
    },
  });
  const parsed = trackRawSchema.safeParse(payload);
  if (!parsed.success) {
    throw new DzshipError("COURIER_ERROR", "The tracking reply is invalid", 424);
  }
  const events: Array<TrackEvent> = (parsed.data.events ?? []).map((item) => ({
    status: item.status,
    rawStatus: item.rawStatus ?? "",
    timestamp: item.timestamp ?? "",
  }));
  return {
    trackingNumber: parsed.data.trackingNumber ?? input.trackingNumber,
    status: parsed.data.status,
    events,
  };
}
