import { z } from "zod";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const credentialsSchema = z.record(z.string(), z.string());

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.codePointAt(i) ?? 0;
  }
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  const secret =
    process.env["DELIVERY_CREDENTIALS_KEY"] ??
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    process.env["SUPABASE_SECRET_KEY"];
  if (secret === undefined || secret === "") {
    throw new Error("Credential encryption is not configured");
  }
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

/**
 * Encrypts courier credentials with AES-GCM. The key stays on the server.
 * @param credentials Courier credential fields.
 * @returns A base64 string holding the IV and the encrypted payload.
 */
export async function encryptCredentials(credentials: Record<string, string>): Promise<string> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = encoder.encode(JSON.stringify(credentials));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  const merged = new Uint8Array(iv.length + encrypted.byteLength);
  merged.set(iv, 0);
  merged.set(new Uint8Array(encrypted), iv.length);
  return toBase64(merged);
}

/**
 * Decrypts credentials saved by encryptCredentials. Server only.
 * @param payload Encrypted base64 value from seller_delivery_accounts.
 * @returns The courier credential fields.
 */
export async function decryptCredentials(payload: string): Promise<Record<string, string>> {
  const key = await getKey();
  const bytes = fromBase64(payload);
  const iv = bytes.slice(0, 12);
  const body = bytes.slice(12);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, body);
  const parsed: unknown = JSON.parse(decoder.decode(plain));
  const result = credentialsSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Stored credentials are invalid");
  }
  return result.data;
}
