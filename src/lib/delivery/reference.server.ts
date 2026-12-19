import { z } from "zod";
import { deliveryAdmin } from "./db.server";
import {
  courierInfoSchema,
  deskInfoSchema,
  getCommunes,
  getCouriers,
  getDesks,
  getWilayas,
} from "./dzship.server";

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const memory = new Map<string, Entry<object>>();

const cacheRowSchema = z.object({
  payload: z.unknown(),
  updated_at: z.string(),
});

const wilayasSchema = z.array(
  z.object({ code: z.number(), nameAr: z.string(), nameFr: z.string() }),
);
const communesSchema = z.array(
  z.object({ wilayaCode: z.number(), nameFr: z.string(), nameAr: z.string() }),
);

/**
 * Caches reference data in memory and in the database for a fixed time.
 * @param key Cache key.
 * @param ttlSeconds Lifetime in seconds.
 * @param loader Loads the value on a cache miss.
 * @param schema Validates the stored database payload.
 * @returns The cached or loaded value.
 */
export async function cached<T extends object>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  schema: z.ZodType<T>,
): Promise<T> {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit !== undefined && hit.expiresAt > now) {
    const parsed = schema.safeParse(hit.value);
    if (parsed.success) {
      return parsed.data;
    }
  }
  const admin = deliveryAdmin();
  const { data } = await admin
    .from("delivery_reference_cache")
    .select("payload, updated_at")
    .eq("cache_key", key)
    .maybeSingle();
  const row = cacheRowSchema.safeParse(data);
  if (row.success) {
    const updatedAt = Date.parse(row.data.updated_at);
    const age = now - updatedAt;
    if (Number.isFinite(age) && age >= 0 && age < ttlSeconds * 1000) {
      const parsed = schema.safeParse(row.data.payload);
      if (parsed.success) {
        memory.set(key, {
          value: parsed.data,
          expiresAt: updatedAt + ttlSeconds * 1000,
        });
        return parsed.data;
      }
    }
  }
  const value = await loader();
  memory.set(key, { value, expiresAt: now + ttlSeconds * 1000 });
  const payload = z.json().parse(value);
  await admin
    .from("delivery_reference_cache")
    .upsert({ cache_key: key, payload, updated_at: new Date(now).toISOString() });
  return value;
}

export function getCouriersCached(): Promise<Array<z.infer<typeof courierInfoSchema>>> {
  return cached("couriers", 86_400, getCouriers, z.array(courierInfoSchema));
}

export function getWilayasCached(): Promise<Array<z.infer<typeof wilayasSchema.element>>> {
  return cached("wilayas", 7 * 86_400, getWilayas, wilayasSchema);
}

export function getCommunesCached(
  wilayaCode: number,
): Promise<Array<z.infer<typeof communesSchema.element>>> {
  return cached(
    `communes:${String(wilayaCode)}`,
    7 * 86_400,
    () => getCommunes(wilayaCode),
    communesSchema,
  );
}

export function getDesksCached(
  courier: string,
  wilayaCode: number,
  credentials: Record<string, string>,
): Promise<Array<z.infer<typeof deskInfoSchema>>> {
  return cached(
    `desks:${courier}:${String(wilayaCode)}`,
    86_400,
    () => getDesks({ courier, credentials, wilayaCode }),
    z.array(deskInfoSchema),
  );
}
