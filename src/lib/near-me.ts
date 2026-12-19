import { z } from "zod";
import { ALGERIA_WILAYAS } from "./algeria-locations";

interface Coordinates {
  latitude: number;
  longitude: number;
}

function getBrowserCoordinates(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || navigator.geolocation === undefined) {
      reject(new Error("Geolocation unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        reject(new Error("Geolocation denied"));
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  });
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/[^a-z0-9]/giu, "")
    .toLowerCase();
}

const nominatimAddressSchema = z.object({
  address: z
    .object({
      state: z.string().optional(),
      province: z.string().optional(),
      city: z.string().optional(),
    })
    .optional(),
});

/**
 * Ask the browser for a position, then map it to an Algerian wilaya.
 * @returns The wilaya name as stored on ads, or null when no match is found.
 */
export async function findMyWilaya(): Promise<string | null> {
  const coords = await getBrowserCoordinates();
  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10` +
    `&lat=${coords.latitude}&lon=${coords.longitude}&accept-language=en`;
  const response = await fetch(url);
  if (!response.ok) {
    return null;
  }
  const parsed = nominatimAddressSchema.safeParse(await response.json());
  if (!parsed.success) {
    return null;
  }
  const address = parsed.data.address;
  const candidates = [address?.state, address?.province, address?.city].filter(
    (value): value is string => value !== undefined && value !== "",
  );
  for (const candidate of candidates) {
    const match = ALGERIA_WILAYAS.find(
      (wilaya) =>
        normalize(wilaya.name) === normalize(candidate) ||
        normalize(candidate).includes(normalize(wilaya.name)),
    );
    if (match !== undefined) {
      return match.name;
    }
  }
  return null;
}
